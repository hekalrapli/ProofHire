import { CircleAlert, CircleCheck } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  CandidateBadge as Badge,
  CandidateButton as Button,
} from "@/components/candidate/CandidateControls";
import { getErrorMessage } from "@/lib/api-client";
import { formatScore } from "@/lib/format";
import { canAssess } from "@/lib/recruiter-challenge";
import { calculateWeightedScore } from "@/lib/scoring";
import type { RecruiterAssessment, RecruiterStage, RecruiterSubmission } from "@/types/recruiter";

const SCORE_OPTIONS = [1, 2, 3, 4, 5];

interface AssessmentFormProps {
  submission: RecruiterSubmission;
  stage: RecruiterStage;
  onSave: (scores: RecruiterAssessment["scores"]) => Promise<void>;
}

export default function AssessmentForm({ submission, stage, onSave }: AssessmentFormProps) {
  const { assessment, applicationId } = submission;
  const { criteria } = stage;
  const savedScores: Record<string, number> = Object.fromEntries(
    assessment?.scores.map(({ criterionId, score }) => [criterionId, score]) ?? [],
  );
  const [scores, setScores] = useState(savedScores);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const isOpen = canAssess(submission);
  const isComplete = criteria.length > 0 && criteria.every(({ id }) => scores[id]);
  const isDirty = criteria.some(({ id }) => scores[id] !== savedScores[id]);
  const savedResult = isDirty ? null : assessment;
  const shownScore = savedResult?.finalScore ?? (isComplete
    ? calculateWeightedScore(criteria.map(({ id, weight }) => ({ weight, score: scores[id] })))
    : null);

  function chooseScore(criterionId: string, score: number) {
    setScores((previous) => ({ ...previous, [criterionId]: score }));
    setSaved(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || !isComplete) return;

    setError(null);
    setSaved(false);
    setIsSaving(true);
    try {
      await onSave(criteria.map(({ id }) => ({ criterionId: id, score: scores[id] })));
      setSaved(true);
    } catch (error) {
      setError(getErrorMessage(error, "Penilaian gagal disimpan. Periksa koneksi, lalu coba lagi."));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 border-t border-stone-200 pt-6">
      <div>
        <h3 className="text-lg font-semibold text-stone-900">Penilaian rubrik</h3>
        <p className="mt-1 text-sm text-stone-600">Beri nilai 1 sampai 5 untuk setiap kriteria.</p>
      </div>

      <ul className="divide-y divide-stone-100">
        {criteria.map(({ id, name, weight, minScore }) => (
          <li key={id} className="flex flex-col items-start gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium wrap-anywhere text-stone-900">{name}</p>
              <p className="text-xs text-stone-600">Bobot {weight}% · Min. score {minScore}</p>
            </div>
            <div role="radiogroup" aria-label={`Nilai ${name}`} className="flex rounded-full bg-stone-100 p-1">
              {SCORE_OPTIONS.map((option) => (
                <label key={option} className="relative">
                  <input
                    type="radio"
                    name={`${submission.id}-${id}`}
                    value={option}
                    checked={scores[id] === option}
                    onChange={() => chooseScore(id, option)}
                    disabled={isSaving || !isOpen}
                    className="peer absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
                  />
                  <span
                    className="grid size-8 place-items-center rounded-full text-sm text-stone-600 transition-colors
                      peer-checked:bg-stone-900 peer-checked:font-semibold peer-checked:text-white
                      peer-not-checked:peer-enabled:peer-hover:bg-white peer-not-checked:peer-disabled:text-stone-400
                      peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-stone-900"
                  >
                    {option}
                  </span>
                </label>
              ))}
            </div>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between gap-4 rounded-xl bg-stone-50 px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-stone-900">Skor akhir</p>
            {savedResult?.decision && (
              <Badge tone={savedResult.decision === "LOLOS" ? "success" : "danger"}>
                {savedResult.decision === "LOLOS" ? "Lolos" : "Tidak lolos"}
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-stone-600">
            {savedResult?.decisionReason ||
              "Dihitung otomatis dari nilai dan bobot setiap kriteria, skala 0 sampai 100."}
            {" "}Ambang lulus {formatScore(stage.passingThreshold)}.
          </p>
          {shownScore !== null && isDirty && (
            <p className="mt-1 text-xs text-stone-600">Belum disimpan.</p>
          )}
        </div>
        <p aria-live="polite" className="shrink-0 text-right">
          <span className="text-4xl font-light tracking-tight text-stone-900">
            {shownScore === null ? "-" : formatScore(shownScore)}
          </span>
          <span className="ml-1 text-xs text-stone-600">/100</span>
        </p>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        {saved && (
          <p role="status" className="flex items-center gap-1.5 text-sm text-green-700">
            <CircleCheck aria-hidden="true" className="size-4" />
            Penilaian tersimpan.
          </p>
        )}
        {isOpen ? (
          <Button type="submit" disabled={isSaving || !isComplete || !isDirty}>
            {isSaving ? "Menyimpan..." : "Simpan penilaian"}
          </Button>
        ) : (
          <p className="text-sm text-stone-600">
            {applicationId && assessment?.decision !== "LOLOS" ? (
              <>
                Lamaran sudah gugur. Aktifkan kembali dari{" "}
                <Link
                  href={`/recruiter/applications/${encodeURIComponent(applicationId)}`}
                  className="font-medium text-stone-900 underline underline-offset-4"
                >
                  ringkasan hasil penilaian
                </Link>{" "}
                untuk menilai ulang.
              </>
            ) : "Kandidat sudah melewati tahap ini, jadi nilainya tidak bisa diubah."}
          </p>
        )}
      </div>
    </form>
  );
}
