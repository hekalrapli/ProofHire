"use client";

import { CircleAlert, CircleCheck, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { postApi } from "@/lib/api-client";
import type { CreateChallengePayload, CreatedChallenge } from "@/types/recruiter";

interface CriterionField {
  key: number;
  name: string;
  weight: string;
}

interface ChallengeFields {
  title: string;
  targetRole: string;
  description: string;
  instructions: string;
}

const EMPTY_FIELDS: ChallengeFields = {
  title: "",
  targetRole: "",
  description: "",
  instructions: "",
};

const SAVE_FAILED_MESSAGE = "Tantangan gagal disimpan. Periksa koneksi, lalu coba lagi.";

const labelClassName = "mb-1.5 block text-sm font-medium text-neutral-800";
const fieldClassName = `w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900
  placeholder:text-neutral-500 focus:border-neutral-900 focus:outline-none
  disabled:bg-neutral-50 disabled:text-neutral-500`;

function toWeight(value: string) {
  const weight = Number(value);
  return Number.isInteger(weight) ? weight : NaN;
}

export default function CreateChallengeForm() {
  const nextKey = useRef(1);
  const [fields, setFields] = useState<ChallengeFields>(EMPTY_FIELDS);
  const [criteria, setCriteria] = useState<CriterionField[]>([
    { key: 0, name: "", weight: "" },
  ]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedChallenge, setSavedChallenge] = useState<CreatedChallenge | null>(null);

  const totalWeight = criteria.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
  const hasWeightInput = criteria.some((item) => item.weight !== "");
  const isTotalValid = totalWeight === 100;

  function updateField(name: keyof ChallengeFields, value: string) {
    setFields((previous) => ({ ...previous, [name]: value }));
  }

  function updateCriterion(key: number, change: Partial<CriterionField>) {
    setCriteria((previous) =>
      previous.map((item) => (item.key === key ? { ...item, ...change } : item)),
    );
  }

  function addCriterion() {
    const key = nextKey.current++;
    setCriteria((previous) => [...previous, { key, name: "", weight: "" }]);
  }

  function removeCriterion(key: number) {
    setCriteria((previous) => previous.filter((item) => item.key !== key));
  }

  function resetForm() {
    setFields(EMPTY_FIELDS);
    setCriteria([{ key: nextKey.current++, name: "", weight: "" }]);
    setError(null);
    setSavedChallenge(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || !isTotalValid) return;

    setError(null);

    const payload: CreateChallengePayload = {
      title: fields.title.trim(),
      targetRole: fields.targetRole.trim(),
      description: fields.description.trim(),
      instructions: fields.instructions.trim(),
      criteria: criteria.map((item) => ({
        name: item.name.trim(),
        weight: toWeight(item.weight),
      })),
    };

    if (!payload.title || !payload.targetRole || !payload.description || !payload.instructions) {
      setError("Judul, posisi, deskripsi, dan instruksi tugas wajib diisi.");
      return;
    }

    const hasInvalidCriterion = payload.criteria.some(
      (item) => !item.name || !(item.weight >= 1 && item.weight <= 100),
    );
    if (hasInvalidCriterion) {
      setError("Setiap kriteria wajib punya nama dan bobot bilangan bulat 1 sampai 100.");
      return;
    }

    setIsSaving(true);

    try {
      setSavedChallenge(await postApi<CreatedChallenge>("/api/challenges", payload));
    } catch (caught) {
      setError(caught instanceof Error && caught.message ? caught.message : SAVE_FAILED_MESSAGE);
    } finally {
      setIsSaving(false);
    }
  }

  if (savedChallenge) {
    return (
      <div role="status" className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-neutral-900">
          <CircleCheck aria-hidden="true" className="size-4 text-green-700" />
          Tantangan tersimpan
        </h2>
        <p className="mt-1 text-sm text-neutral-600">
          {savedChallenge.title} sudah tersimpan dengan{" "}
          {savedChallenge.stage.criteria.length} kriteria penilaian dan sekarang bisa
          dilamar kandidat.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href={{ pathname: "/recruiter/challenges", query: { id: savedChallenge.id } }}
            className="rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800"
          >
            Buka penilaian karya
          </Link>
          <button
            type="button"
            onClick={resetForm}
            className="rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50"
          >
            Buat tantangan lain
          </button>
        </div>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={handleSubmit} noValidate className="space-y-10">
      <section>
        <h2 className="text-lg font-semibold text-neutral-900">Informasi tantangan</h2>
        <p className="mt-1 text-sm text-neutral-600">Tantangan berisi satu tahap pengerjaan.</p>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="title" className={labelClassName}>
              Judul tantangan
            </label>
            <input
              id="title"
              value={fields.title}
              onChange={(event) => updateField("title", event.target.value)}
              maxLength={200}
              placeholder="Contoh: REST API Layanan Antrean Klinik"
              disabled={isSaving}
              className={fieldClassName}
            />
          </div>

          <div>
            <label htmlFor="targetRole" className={labelClassName}>
              Posisi yang dituju
            </label>
            <input
              id="targetRole"
              value={fields.targetRole}
              onChange={(event) => updateField("targetRole", event.target.value)}
              maxLength={150}
              placeholder="Contoh: Backend Engineer (Entry Level)"
              disabled={isSaving}
              className={fieldClassName}
            />
          </div>

          <div>
            <label htmlFor="description" className={labelClassName}>
              Deskripsi
            </label>
            <textarea
              id="description"
              rows={3}
              value={fields.description}
              onChange={(event) => updateField("description", event.target.value)}
              placeholder="Latar belakang masalah yang perlu diselesaikan kandidat."
              disabled={isSaving}
              className={`${fieldClassName} block`}
            />
          </div>

          <div>
            <label htmlFor="instructions" className="block text-sm font-medium text-neutral-800">
              Instruksi tugas
            </label>
            <p id="instructions-hint" className="mb-1.5 text-xs text-neutral-500">
              Instruksi untuk tahap 1.
            </p>
            <textarea
              id="instructions"
              rows={4}
              aria-describedby="instructions-hint"
              value={fields.instructions}
              onChange={(event) => updateField("instructions", event.target.value)}
              placeholder={"1. Sediakan endpoint REST API daftar antrean.\n2. Gunakan database relasional dengan migrasi dan seed."}
              disabled={isSaving}
              className={`${fieldClassName} block`}
            />
          </div>
        </div>
      </section>

      <section className="border-t border-neutral-200 pt-8">
        <h2 className="text-lg font-semibold text-neutral-900">Rubrik penilaian</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Setiap kriteria memiliki bobot dalam persen. Total bobot harus 100%.
        </p>

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)_6rem_2rem] gap-x-2 text-xs text-neutral-500">
          <span>Nama kriteria</span>
          <span>Bobot</span>
        </div>

        <ul className="mt-1.5 space-y-2">
          {criteria.map((item, index) => (
            <li key={item.key} className="grid grid-cols-[minmax(0,1fr)_6rem_2rem] items-center gap-x-2">
              <input
                aria-label={`Nama kriteria ${index + 1}`}
                value={item.name}
                onChange={(event) => updateCriterion(item.key, { name: event.target.value })}
                maxLength={150}
                placeholder="Contoh: Fungsionalitas"
                disabled={isSaving}
                className={fieldClassName}
              />
              <div className="relative">
                <input
                  aria-label={`Bobot kriteria ${index + 1} dalam persen`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100}
                  step={1}
                  value={item.weight}
                  onChange={(event) => updateCriterion(item.key, { weight: event.target.value })}
                  placeholder="0"
                  disabled={isSaving}
                  className={`${fieldClassName} pr-7 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-neutral-500"
                >
                  %
                </span>
              </div>
              <button
                type="button"
                onClick={() => removeCriterion(item.key)}
                disabled={isSaving || criteria.length === 1}
                aria-label={`Hapus kriteria ${index + 1}`}
                title="Hapus kriteria"
                className="grid size-8 place-items-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={addCriterion}
          disabled={isSaving}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-3.5 py-1.5 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus aria-hidden="true" className="size-4" />
          Tambah kriteria
        </button>

        <div className="mt-5 border-t border-neutral-200 pt-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-neutral-900">Total bobot</span>
            <span
              aria-live="polite"
              className={`flex items-center gap-1.5 font-medium ${
                isTotalValid
                  ? "text-green-700"
                  : hasWeightInput
                    ? "text-red-700"
                    : "text-neutral-600"
              }`}
            >
              {isTotalValid && <CircleCheck aria-hidden="true" className="size-4" />}
              {!isTotalValid && hasWeightInput && (
                <CircleAlert aria-hidden="true" className="size-4" />
              )}
              {totalWeight}%
            </span>
          </div>
          {!isTotalValid && hasWeightInput && (
            <p className="mt-1.5 text-xs text-red-700">
              Total bobot harus tepat 100% agar tantangan dapat disimpan.
            </p>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSaving || !isTotalValid}
          className="rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-400"
        >
          {isSaving ? "Menyimpan..." : "Simpan tantangan"}
        </button>
      </div>
    </form>
  );
}
