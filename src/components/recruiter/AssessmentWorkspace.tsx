"use client";

import { ChevronDown, CircleAlert, CircleCheck, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import LoadError from "@/components/layout/LoadError";
import { postApi } from "@/lib/api-client";
import { useApiData } from "@/lib/use-api-data";
import type {
  Criterion,
  RecruiterAssessment,
  RecruiterChallengeDetail,
  RecruiterChallengeItem,
  RecruiterSubmission,
} from "@/types/recruiter";

const SCORE_OPTIONS = [1, 2, 3, 4, 5];
const SAVE_FAILED_MESSAGE = "Penilaian gagal disimpan. Periksa koneksi, lalu coba lagi.";
const scoreFormat = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function calculateFinalScore(criteria: Criterion[], scores: Record<string, number>) {
  const total = criteria.reduce((sum, { id, weight }) => sum + (weight * scores[id]) / 5, 0);
  return Math.round(total * 10) / 10;
}

export default function AssessmentWorkspace({ initialChallengeId }: { initialChallengeId?: string }) {
  const [requestedId, setRequestedId] = useState(initialChallengeId);
  const list = useApiData<RecruiterChallengeItem[]>("/api/challenges");
  const challenges = list.data ?? [];
  const challengeId = challenges.find(({ id }) => id === requestedId)?.id ?? challenges[0]?.id;
  const detail = useApiData<RecruiterChallengeDetail>(
    challengeId ? `/api/challenges/${encodeURIComponent(challengeId)}` : null,
  );

  return (
    <div className="mt-7 space-y-6">
      {list.isLoading && <p role="status" className="text-sm text-neutral-600">Memuat daftar tantangan...</p>}
      {list.error && <LoadError message={list.error} retry={list.retry} />}
      {list.data?.length === 0 && (
        <div className="rounded-2xl border border-neutral-200 px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-neutral-900">Belum ada tantangan</h2>
          <p className="mt-2 text-sm text-neutral-600">
            Buat tantangan dulu supaya kandidat bisa melamar dan mengirim karya.
          </p>
          <Link
            href="/recruiter/challenges/new"
            className="mt-5 inline-block rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800"
          >
            Buat tantangan
          </Link>
        </div>
      )}
      {challengeId && (
        <div className="w-full sm:max-w-sm">
          <label htmlFor="challenge" className="mb-1.5 block text-sm font-medium text-neutral-800">
            Tantangan
          </label>
          <div className="relative">
            <select
              id="challenge"
              value={challengeId}
              onChange={(event) => setRequestedId(event.target.value)}
              className="w-full appearance-none rounded-lg border border-neutral-300 bg-white py-2 pr-9 pl-3 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
            >
              {challenges.map(({ id, title, submissionCount }) => (
                <option key={id} value={id}>{title} ({submissionCount} karya)</option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-neutral-500"
            />
          </div>
        </div>
      )}
      {detail.isLoading && <p role="status" className="text-sm text-neutral-600">Memuat karya masuk...</p>}
      {detail.error && <LoadError message={detail.error} retry={detail.retry} />}
      {detail.data && <SubmissionReview key={detail.data.id} challenge={detail.data} />}
    </div>
  );
}

function SubmissionReview({ challenge }: { challenge: RecruiterChallengeDetail }) {
  const [submissions, setSubmissions] = useState(challenge.submissions);
  const [selectedId, setSelectedId] = useState(submissions[0]?.id);
  const selected = submissions.find(({ id }) => id === selectedId);

  function updateAssessment(submissionId: string, assessment: RecruiterAssessment) {
    setSubmissions((previous) => previous.map((submission) =>
      submission.id === submissionId ? { ...submission, assessment } : submission,
    ));
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(13rem,29%)_minmax(0,1fr)] xl:gap-10">
      <section aria-label="Daftar karya masuk">
        <h2 className="mb-2 px-4 text-xs text-neutral-500">Karya masuk</h2>
        {submissions.length === 0 && (
          <p className="px-4 text-sm text-neutral-600">Belum ada karya masuk untuk tantangan ini.</p>
        )}
        <ul className="space-y-1">
          {submissions.map((submission) => (
            <li key={submission.id}>
              <button
                type="button"
                aria-pressed={submission.id === selectedId}
                onClick={() => setSelectedId(submission.id)}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-4 py-3 text-left transition-colors hover:bg-neutral-50 aria-pressed:bg-neutral-100"
              >
                <span className="text-sm font-semibold text-neutral-900">{submission.candidate.name}</span>
                {submission.assessment ? (
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
                    Sudah dinilai
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-neutral-200/70 px-2 py-0.5 text-xs text-neutral-700">
                    Belum dinilai
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </section>
      {selected && (
        <AssessmentForm
          key={selected.id}
          submission={selected}
          criteria={challenge.stage.criteria}
          onSaved={(assessment) => updateAssessment(selected.id, assessment)}
        />
      )}
    </div>
  );
}

function AssessmentForm({
  submission,
  criteria,
  onSaved,
}: {
  submission: RecruiterSubmission;
  criteria: Criterion[];
  onSaved: (assessment: RecruiterAssessment) => void;
}) {
  const savedScores: Record<string, number> = Object.fromEntries(
    submission.assessment?.scores.map(({ criterionId, score }) => [criterionId, score]) ?? [],
  );
  const [scores, setScores] = useState(savedScores);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const isComplete = criteria.length > 0 && criteria.every(({ id }) => scores[id]);
  const isDirty = criteria.some(({ id }) => scores[id] !== savedScores[id]);
  const shownScore = submission.assessment && !isDirty
    ? submission.assessment.finalScore
    : isComplete ? calculateFinalScore(criteria, scores) : null;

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
      const assessment = await postApi<RecruiterAssessment>(
        `/api/submissions/${encodeURIComponent(submission.id)}/assessment`,
        { scores: criteria.map(({ id }) => ({ criterionId: id, score: scores[id] })) },
      );
      onSaved(assessment);
      setSaved(true);
    } catch (error) {
      setError(error instanceof Error && !(error instanceof TypeError) ? error.message : SAVE_FAILED_MESSAGE);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <article className="min-w-0 space-y-6">
      <header>
        <h2 className="text-lg font-semibold text-neutral-900">{submission.candidate.name}</h2>
        <p className="text-sm text-neutral-600">{submission.candidate.email}</p>

        <p className="mt-4 text-xs text-neutral-500">Tautan repositori</p>
        <a
          href={submission.repositoryUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm wrap-anywhere text-neutral-900 underline underline-offset-4"
        >
          {submission.repositoryUrl}
          <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
        </a>

        <p className="mt-3 text-xs text-neutral-500">Ringkasan singkat</p>
        <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-neutral-900">
          {submission.summary}
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-5 border-t border-neutral-200 pt-6">
        <div>
          <h3 className="text-lg font-semibold text-neutral-900">Penilaian rubrik</h3>
          <p className="mt-1 text-sm text-neutral-600">Beri nilai 1 sampai 5 untuk setiap kriteria.</p>
        </div>

        <ul className="divide-y divide-neutral-100">
          {criteria.map(({ id, name, weight }) => (
            <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-medium text-neutral-900">{name}</p>
                <p className="text-xs text-neutral-500">Bobot {weight}%</p>
              </div>
              <div role="radiogroup" aria-label={`Nilai ${name}`} className="flex rounded-full bg-neutral-100 p-1">
                {SCORE_OPTIONS.map((option) => {
                  const isSelected = scores[id] === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={isSaving}
                      onClick={() => chooseScore(id, option)}
                      className={`grid size-8 place-items-center rounded-full text-sm transition disabled:cursor-not-allowed ${
                        isSelected
                          ? "bg-neutral-900 font-semibold text-white"
                          : "text-neutral-600 hover:bg-white hover:text-neutral-900"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between gap-4 rounded-xl bg-neutral-50 px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-neutral-900">Skor akhir</p>
            <p className="mt-0.5 text-xs text-neutral-500">
              Dihitung otomatis dari nilai dan bobot setiap kriteria, skala 0 sampai 100.
            </p>
            {shownScore !== null && isDirty && (
              <p className="mt-1 text-xs text-neutral-600">Belum disimpan.</p>
            )}
          </div>
          <p aria-live="polite" className="shrink-0 text-right">
            <span className="text-4xl font-light tracking-tight text-neutral-900">
              {shownScore === null ? "-" : scoreFormat.format(shownScore)}
            </span>
            <span className="ml-1 text-xs text-neutral-500">/100</span>
          </p>
        </div>

        {error && (
          <div role="alert" className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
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
          <button
            type="submit"
            disabled={isSaving || !isComplete || !isDirty}
            className="rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-400"
          >
            {isSaving ? "Menyimpan..." : "Simpan penilaian"}
          </button>
        </div>
      </form>
    </article>
  );
}
