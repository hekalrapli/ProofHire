"use client";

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

const selectClass = "rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 disabled:opacity-60";
const saveClass = "rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50";
const scoreFormat = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default function AssessmentWorkspace({ initialChallengeId }: { initialChallengeId?: string }) {
  const [requestedId, setRequestedId] = useState(initialChallengeId);
  const list = useApiData<RecruiterChallengeItem[]>("/api/challenges");
  const challenges = list.data ?? [];
  const challengeId = challenges.find(({ id }) => id === requestedId)?.id ?? challenges[0]?.id;
  const detail = useApiData<RecruiterChallengeDetail>(
    challengeId ? `/api/challenges/${encodeURIComponent(challengeId)}` : null,
  );

  return (
    <div className="mt-7 space-y-5">
      {list.isLoading && <p role="status" className="text-sm text-neutral-600">Memuat daftar tantangan...</p>}
      {list.error && <LoadError message={list.error} retry={list.retry} />}
      {list.data?.length === 0 && (
        <p className="text-sm text-neutral-600">
          Belum ada tantangan. <Link href="/recruiter/challenges/new" className="underline">Buat tantangan</Link>
        </p>
      )}
      {challengeId && (
        <label className="flex max-w-lg flex-col gap-1.5 text-sm font-medium text-neutral-800">
          Pilih tantangan
          <select
            className={selectClass}
            value={challengeId}
            onChange={(event) => setRequestedId(event.target.value)}
          >
            {challenges.map(({ id, title, submissionCount }) => (
              <option key={id} value={id}>{title} ({submissionCount} karya)</option>
            ))}
          </select>
        </label>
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
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(12rem,30%)_minmax(0,1fr)]">
      <section aria-label="Daftar karya masuk">
        <h2 className="mb-2 text-sm font-semibold text-neutral-900">Karya masuk</h2>
        {submissions.length === 0 && <p className="text-sm text-neutral-600">Belum ada karya masuk.</p>}
        <ul className="space-y-1">
          {submissions.map((submission) => (
            <li key={submission.id}>
              <button
                type="button"
                aria-pressed={submission.id === selectedId}
                onClick={() => setSelectedId(submission.id)}
                className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-neutral-50 aria-pressed:bg-neutral-100"
              >
                <span className="block font-semibold text-neutral-900">{submission.candidate.name}</span>
                <span className="text-xs text-neutral-600">
                  {submission.assessment ? "Sudah dinilai" : "Belum dinilai"}
                </span>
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
  const [scores, setScores] = useState<Record<string, number>>(() =>
    Object.fromEntries(submission.assessment?.scores.map(({ criterionId, score }) => [criterionId, score]) ?? []),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const isComplete = criteria.length > 0 && criteria.every(({ id }) => scores[id]);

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
      setError(error instanceof Error ? error.message : "Penilaian gagal disimpan. Coba lagi.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <article className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
      <header>
        <h2 className="text-lg font-semibold text-neutral-900">{submission.candidate.name}</h2>
        <p className="text-sm text-neutral-600">{submission.candidate.email}</p>
      </header>
      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-xs text-neutral-500">Tautan repositori</dt>
          <dd>
            <a href={submission.repositoryUrl} target="_blank" rel="noopener noreferrer" className="wrap-anywhere underline">
              {submission.repositoryUrl}
            </a>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500">Ringkasan singkat</dt>
          <dd className="wrap-anywhere whitespace-pre-line">{submission.summary}</dd>
        </div>
      </dl>

      <form onSubmit={handleSubmit} className="space-y-4 border-t border-neutral-200 pt-5">
        <h3 className="font-semibold text-neutral-900">Rubrik penilaian</h3>
        <p className="text-sm text-neutral-600">Beri nilai 1–5 untuk setiap kriteria.</p>
        {criteria.map(({ id, name, weight }) => (
          <label key={id} className="flex items-center justify-between gap-3 text-sm font-medium text-neutral-800">
            <span>{name} <span className="text-neutral-500">({weight}%)</span></span>
            <select
              value={scores[id] || ""}
              required
              disabled={isSaving}
              className={selectClass}
              onChange={(event) => {
                const score = Number(event.target.value);
                setScores((previous) => ({ ...previous, [id]: score }));
                setSaved(false);
              }}
            >
              <option value="">Pilih nilai</option>
              {[1, 2, 3, 4, 5].map((score) => <option key={score} value={score}>{score}</option>)}
            </select>
          </label>
        ))}
        {submission.assessment && (
          <p className="rounded-lg bg-neutral-100 p-3 text-sm font-semibold text-neutral-900">
            Skor akhir: {scoreFormat.format(submission.assessment.finalScore)} / 100
          </p>
        )}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {saved && <p role="status" className="text-sm text-green-700">Penilaian tersimpan.</p>}
        <button type="submit" disabled={isSaving || !isComplete} className={saveClass}>
          {isSaving ? "Menyimpan..." : "Simpan penilaian"}
        </button>
      </form>
    </article>
  );
}
