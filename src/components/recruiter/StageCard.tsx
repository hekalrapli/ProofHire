import { ArrowDown, ArrowUp, ChevronDown, CircleAlert, CircleCheck, Lock, Plus, Trash2 } from "lucide-react";
import { useId, useRef, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import {
  CandidateBadge as Badge,
  CandidateButton as Button,
} from "@/components/candidate/CandidateControls";
import {
  createCriterion,
  getTotalWeight,
  isValidMinScore,
  isValidThreshold,
  isValidWeight,
  type CriterionFields,
  type StageFields,
} from "@/lib/challenge-form";
import { FieldLabel, NumberInput, TextAreaField, TextField, fieldClassName } from "./FormField";
import IconButton from "./IconButton";

interface StageCardProps {
  stage: StageFields;
  stageNumber: number;
  isOpen: boolean;
  showErrors: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  canRemove: boolean;
  onToggle: () => void;
  onMove: (offset: 1 | -1) => void;
  onRemove: () => void;
  onChange: (change: Partial<StageFields>) => void;
}

export default function StageCard({
  stage,
  stageNumber,
  isOpen,
  showErrors,
  canMoveUp,
  canMoveDown,
  canRemove,
  onToggle,
  onMove,
  onRemove,
  onChange,
}: StageCardProps) {
  const contentId = useId();
  const thresholdId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const totalWeight = getTotalWeight(stage.criteria);
  const name = stage.title.trim() || `Tahap ${stageNumber}`;

  function handleMove(event: MouseEvent<HTMLButtonElement>, offset: 1 | -1) {
    const button = event.currentTarget;
    flushSync(() => onMove(offset));
    // Kartu yang berpindah kehilangan fokus, jadi fokus keyboard dikembalikan.
    (button.disabled ? toggleRef.current : button)?.focus();
  }

  return (
    <li className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          aria-hidden="true"
          className="grid size-6 shrink-0 place-items-center rounded-full bg-stone-900 text-xs font-medium text-white"
        >
          {stageNumber}
        </span>
        <div className="min-w-32 flex-1">
          <h3 className="truncate text-sm font-semibold text-stone-900">{name}</h3>
          {!isOpen && (
            <p className={`text-xs ${totalWeight === 100 ? "text-stone-600" : "text-red-700"}`}>
              {stage.criteria.length} kriteria ·{" "}
              {totalWeight === 100 ? `Ambang lulus ${stage.passingThreshold}` : `Total bobot ${totalWeight}%`}
            </p>
          )}
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
          {stage.rubricLocked && (
            <Badge tone="outline">
              <span className="flex items-center gap-1">
                <Lock aria-hidden="true" className="size-3" />
                Rubrik terkunci
              </span>
            </Badge>
          )}
          <div className="flex">
            <IconButton
              label={`Naikkan tahap ${name}`}
              disabled={!canMoveUp}
              onClick={(event) => handleMove(event, -1)}
            >
              <ArrowUp aria-hidden="true" className="size-4" />
            </IconButton>
            <IconButton
              label={`Turunkan tahap ${name}`}
              disabled={!canMoveDown}
              onClick={(event) => handleMove(event, 1)}
            >
              <ArrowDown aria-hidden="true" className="size-4" />
            </IconButton>
            <IconButton
              label={`Hapus tahap ${name}`}
              title={stage.hasSubmissions ? "Tahap yang sudah menerima karya tidak bisa dihapus" : undefined}
              disabled={!canRemove}
              onClick={onRemove}
            >
              <Trash2 aria-hidden="true" className="size-4" />
            </IconButton>
            <IconButton
              ref={toggleRef}
              label={`${isOpen ? "Tutup" : "Buka"} tahap ${name}`}
              aria-expanded={isOpen}
              aria-controls={isOpen ? contentId : undefined}
              onClick={onToggle}
            >
              <ChevronDown
                aria-hidden="true"
                className={`size-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
              />
            </IconButton>
          </div>
        </div>
      </div>

      {isOpen && (
        <div id={contentId} className="mt-5 space-y-4">
          <TextField
            label="Nama tahap"
            value={stage.title}
            onChange={(title) => onChange({ title })}
            invalid={showErrors && !stage.title.trim()}
            maxLength={120}
            placeholder="Contoh: Penyaringan"
          />
          <TextAreaField
            label="Instruksi tugas"
            value={stage.instructions}
            onChange={(instructions) => onChange({ instructions })}
            invalid={showErrors && !stage.instructions.trim()}
            rows={3}
            placeholder={"1. Sediakan endpoint REST API daftar antrean.\n2. Gunakan database relasional dengan migrasi dan seed."}
          />
          <div className="w-40">
            <FieldLabel htmlFor={thresholdId}>Passing threshold</FieldLabel>
            <div className="relative">
              <NumberInput
                id={thresholdId}
                inputMode="decimal"
                min={0}
                max={100}
                step={0.1}
                value={stage.passingThreshold}
                onChange={(passingThreshold) => onChange({ passingThreshold })}
                invalid={showErrors && !isValidThreshold(stage.passingThreshold)}
                disabled={stage.rubricLocked}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-stone-500"
              >
                /100
              </span>
            </div>
          </div>

          <RubricFields
            criteria={stage.criteria}
            totalWeight={totalWeight}
            isLocked={stage.rubricLocked}
            showErrors={showErrors}
            onChange={(criteria) => onChange({ criteria })}
          />
        </div>
      )}
    </li>
  );
}

function RubricFields({
  criteria,
  totalWeight,
  isLocked,
  showErrors,
  onChange,
}: {
  criteria: CriterionFields[];
  totalWeight: number;
  isLocked: boolean;
  showErrors: boolean;
  onChange: (criteria: CriterionFields[]) => void;
}) {
  const isTotalValid = totalWeight === 100;
  const hasWeightInput = criteria.some(({ weight }) => weight !== "");
  const columns = isLocked
    ? "grid-cols-2 sm:grid-cols-[minmax(0,1fr)_6rem_7rem]"
    : "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2rem] sm:grid-cols-[minmax(0,1fr)_6rem_7rem_2rem]";

  function updateCriterion(key: string, change: Partial<CriterionFields>) {
    onChange(criteria.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }

  return (
    <fieldset disabled={isLocked} className="min-w-0">
      <legend className="text-sm font-medium text-stone-900">Rubrik penilaian</legend>
      {isLocked && (
        <p className="mt-1 text-xs text-stone-600">
          Passing threshold dan rubrik tidak bisa diubah karena tahap ini sudah punya penilaian.
        </p>
      )}

      <div aria-hidden="true" className={`mt-3 hidden gap-x-2 text-xs text-stone-600 sm:grid ${columns}`}>
        <span>Nama kriteria</span>
        <span>Bobot (%)</span>
        <span>Min. score (/5)</span>
      </div>

      <ul className="mt-2 space-y-4 sm:mt-1.5 sm:space-y-2">
        {criteria.map((item, index) => (
          <li key={item.key} className={`grid items-end gap-2 sm:items-center ${columns}`}>
            <div className={isLocked ? "col-span-2 sm:col-span-1" : "col-span-3 sm:col-span-1"}>
              <MobileCaption>Nama kriteria</MobileCaption>
              <input
                aria-label={`Nama kriteria ${index + 1}`}
                aria-invalid={showErrors && !item.name.trim()}
                value={item.name}
                onChange={(event) => updateCriterion(item.key, { name: event.target.value })}
                maxLength={150}
                placeholder="Contoh: Fungsionalitas"
                className={fieldClassName}
              />
            </div>
            <div>
              <MobileCaption>Bobot (%)</MobileCaption>
              <NumberInput
                aria-label={`Bobot kriteria ${index + 1} dalam persen`}
                inputMode="numeric"
                min={1}
                max={100}
                value={item.weight}
                onChange={(weight) => updateCriterion(item.key, { weight })}
                invalid={showErrors && !isValidWeight(item.weight)}
                placeholder="0"
              />
            </div>
            <div>
              <MobileCaption>Min. score (/5)</MobileCaption>
              <NumberInput
                aria-label={`Min. score kriteria ${index + 1}, skala 1 sampai 5`}
                inputMode="numeric"
                min={1}
                max={5}
                value={item.minScore}
                onChange={(minScore) => updateCriterion(item.key, { minScore })}
                invalid={showErrors && !isValidMinScore(item.minScore)}
                placeholder="1"
              />
            </div>
            {!isLocked && (
              <IconButton
                label={`Hapus kriteria ${index + 1}`}
                disabled={criteria.length === 1}
                onClick={() => onChange(criteria.filter(({ key }) => key !== item.key))}
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </IconButton>
            )}
          </li>
        ))}
      </ul>

      {!isLocked && (
        <div className="mt-3">
          <Button variant="outline" size="sm" onClick={() => onChange([...criteria, createCriterion()])}>
            <Plus aria-hidden="true" className="size-3.5" />
            Tambah kriteria
          </Button>
        </div>
      )}

      <div className="mt-4 border-t border-stone-200 pt-4">
        <div className="flex items-center justify-between text-sm font-medium">
          <span className="text-stone-900">Total bobot</span>
          <span
            aria-live="polite"
            className={`flex items-center gap-1.5 ${
              isTotalValid ? "text-green-700" : hasWeightInput ? "text-red-700" : "text-stone-600"
            }`}
          >
            {isTotalValid && <CircleCheck aria-hidden="true" className="size-4" />}
            {!isTotalValid && hasWeightInput && <CircleAlert aria-hidden="true" className="size-4" />}
            {totalWeight}%
          </span>
        </div>
        {!isTotalValid && hasWeightInput && (
          <p className="mt-1 text-xs text-red-700">Total bobot harus 100%.</p>
        )}
      </div>
    </fieldset>
  );
}

function MobileCaption({ children }: { children: string }) {
  return <span aria-hidden="true" className="mb-1 block text-xs text-stone-600 sm:hidden">{children}</span>;
}
