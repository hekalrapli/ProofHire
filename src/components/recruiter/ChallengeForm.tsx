import { CircleAlert, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { CandidateButton as Button } from "@/components/candidate/CandidateControls";
import { getErrorMessage } from "@/lib/api-client";
import {
  canMoveStage,
  canRemoveStage,
  createChallengeFields,
  createStage,
  findChallengeError,
  hasFullWeight,
  moveStage,
  toChallengePayload,
  type ChallengeFields,
  type StageFields,
} from "@/lib/challenge-form";
import type { ChallengePayload, RecruiterChallengeDetail } from "@/types/recruiter";
import { TextAreaField, TextField } from "./FormField";
import StageCard from "./StageCard";

interface ChallengeFormProps {
  challenge?: RecruiterChallengeDetail;
  submitLabel: string;
  onSave: (payload: ChallengePayload) => Promise<void>;
}

export default function ChallengeForm({ challenge, submitLabel, onSave }: ChallengeFormProps) {
  const [fields, setFields] = useState(() => createChallengeFields(challenge));
  const [openStageKey, setOpenStageKey] = useState<string | null>(fields.stages[0].key);
  const [showErrors, setShowErrors] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { stages } = fields;
  const incompleteStages = stages.flatMap((stage, index) => hasFullWeight(stage) ? [] : [index + 1]);

  function updateInfo(change: Partial<Omit<ChallengeFields, "stages">>) {
    setFields((previous) => ({ ...previous, ...change }));
  }

  function updateStages(update: (previous: StageFields[]) => StageFields[]) {
    setFields((previous) => ({ ...previous, stages: update(previous.stages) }));
  }

  function addStage() {
    const stage = createStage();
    updateStages((previous) => [...previous, stage]);
    setOpenStageKey(stage.key);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || incompleteStages.length > 0) return;

    const invalid = findChallengeError(fields);
    setShowErrors(invalid !== null);
    setError(invalid?.message ?? null);
    if (invalid) {
      if (invalid.stageKey) setOpenStageKey(invalid.stageKey);
      return;
    }

    setIsSaving(true);
    try {
      await onSave(toChallengePayload(fields));
    } catch (error) {
      setError(getErrorMessage(error, "Tantangan gagal disimpan. Periksa koneksi, lalu coba lagi."));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form method="post" noValidate onSubmit={handleSubmit}>
      <fieldset disabled={isSaving} className="min-w-0 space-y-10">
        <section>
          <h2 className="text-lg font-semibold text-stone-900">Informasi tantangan</h2>
          <div className="mt-5 space-y-4">
            <TextField
              label="Judul tantangan"
              value={fields.title}
              onChange={(title) => updateInfo({ title })}
              invalid={showErrors && !fields.title.trim()}
              maxLength={200}
              placeholder="Contoh: REST API Layanan Antrean Klinik"
            />
            <TextField
              label="Posisi yang dituju"
              value={fields.targetRole}
              onChange={(targetRole) => updateInfo({ targetRole })}
              invalid={showErrors && !fields.targetRole.trim()}
              maxLength={150}
              placeholder="Contoh: Backend Engineer (Entry Level)"
            />
            <TextAreaField
              label="Deskripsi"
              value={fields.description}
              onChange={(description) => updateInfo({ description })}
              invalid={showErrors && !fields.description.trim()}
              rows={3}
              placeholder="Latar belakang masalah yang perlu diselesaikan kandidat."
            />
          </div>
        </section>

        <section className="border-t border-stone-200 pt-8">
          <h2 className="text-lg font-semibold text-stone-900">Tahap seleksi</h2>
          <p className="mt-1 text-sm text-stone-600">
            {stages.some(({ orderLocked }) => orderLocked)
              ? "Urutan tahap terkunci karena sudah ada kandidat yang melewati tahap."
              : "Kandidat mengerjakan tahap sesuai urutan. Total bobot rubrik setiap tahap harus 100%."}
          </p>

          <ol className="mt-5 space-y-3">
            {stages.map((stage, index) => (
              <StageCard
                key={stage.key}
                stage={stage}
                stageNumber={index + 1}
                isOpen={stage.key === openStageKey}
                showErrors={showErrors}
                canMoveUp={canMoveStage(stages, index, -1)}
                canMoveDown={canMoveStage(stages, index, 1)}
                canRemove={canRemoveStage(stages, index)}
                onToggle={() => setOpenStageKey(stage.key === openStageKey ? null : stage.key)}
                onMove={(offset) => updateStages((previous) => moveStage(previous, index, offset))}
                onRemove={() => updateStages((previous) => previous.filter(({ key }) => key !== stage.key))}
                onChange={(change) => updateStages((previous) =>
                  previous.map((item) => (item.key === stage.key ? { ...item, ...change } : item)),
                )}
              />
            ))}
          </ol>

          <div className="mt-4">
            <Button variant="outline" onClick={addStage}>
              <Plus aria-hidden="true" className="size-4" />
              Tambah tahap
            </Button>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
          {incompleteStages.length > 0 && (
            <p className="text-sm text-stone-600">
              Total bobot tahap {incompleteStages.join(", ")} belum 100%.
            </p>
          )}
          <Button type="submit" disabled={incompleteStages.length > 0}>
            {isSaving ? "Menyimpan..." : submitLabel}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
