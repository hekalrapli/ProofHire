"use client";

import { ArrowRight, ChevronDown, ExternalLink, Pencil } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CandidateBadge as Badge } from "@/components/candidate/CandidateControls";
import LoadError from "@/components/layout/LoadError";
import { jsonRequest } from "@/lib/api-client";
import { getRecruiterApi } from "@/lib/recruiter-api";
import {
  formatStageLabel,
  listStageSubmissions,
  needsReassessment,
  normalizeAssessmentResult,
  normalizeRecruiterChallenge,
} from "@/lib/recruiter-challenge";
import { useApiData } from "@/lib/use-api-data";
import type {
  AiSummaryResult,
  AssessmentResponse,
  RecruiterAssessment,
  RecruiterChallengeDetail,
  RecruiterChallengeItem,
  RecruiterChallengeResponse,
  RecruiterSubmission,
} from "@/types/recruiter";
import AiSummaryPanel, { type AiSummaryStatus } from "./AiSummaryPanel";
import AssessmentForm from "./AssessmentForm";

const outlineLinkClassName = `inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white
  text-stone-900 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-stone-900`;

// Pilihan disimpan di URL supaya tidak hilang saat recruiter kembali dari halaman lain.
function saveSelection(selection: { id: string; submission?: string }) {
  window.history.replaceState(null, "", `?${new URLSearchParams(selection)}`);
}

export default function AssessmentWorkspace({ demo = false }: { demo?: boolean }) {
  const request = getRecruiterApi(demo);
  const requestedId = useSearchParams().get("id");
  const list = useApiData<RecruiterChallengeItem[]>("/api/challenges", request);
  const challenges = list.data ?? [];
  const challengeId = challenges.find(({ id }) => id === requestedId)?.id ?? challenges[0]?.id;
  const detail = useApiData<RecruiterChallengeResponse>(
    challengeId ? `/api/challenges/${encodeURIComponent(challengeId)}` : null,
    request,
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-8 lg:px-12 lg:py-12">
      <header className="flex flex-wrap items-start justify-between gap-x-8 gap-y-5">
        <div>
          <h1 className="text-3xl font-normal tracking-tight text-stone-900">Penilaian karya</h1>
          <p className="mt-1 text-sm text-stone-600">
            Nilai karya kandidat yang masuk pada tantanganmu.
          </p>
        </div>

        {challengeId && (
          <div className="w-full lg:w-[26rem]">
            <label htmlFor="challenge" className="mb-1.5 block text-sm font-medium text-stone-900">
              Tantangan
            </label>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <select
                  id="challenge"
                  value={challengeId}
                  onChange={(event) => saveSelection({ id: event.target.value })}
                  className="w-full appearance-none truncate rounded-lg border border-stone-300 bg-white py-2 pr-9 pl-3
                    text-sm text-stone-900 focus-visible:border-stone-900 focus-visible:outline-2
                    focus-visible:outline-offset-1 focus-visible:outline-stone-900"
                >
                  {challenges.map(({ id, title, submissionCount }) => (
                    <option key={id} value={id}>{title} ({submissionCount} karya)</option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-stone-500"
                />
              </div>
              <Link
                href={`/recruiter/challenges/${encodeURIComponent(challengeId)}/edit`}
                aria-label="Ubah tantangan"
                className={`${outlineLinkClassName} px-4 text-sm font-medium`}
              >
                <Pencil aria-hidden="true" className="size-3.5" />
                Ubah
              </Link>
            </div>
          </div>
        )}
      </header>

      <div className="mt-8 space-y-6">
        {list.isLoading && <p role="status" className="text-sm text-stone-600">Memuat daftar tantangan...</p>}
        {list.error && <LoadError message={list.error} retry={list.retry} />}
        {list.data?.length === 0 && (
          <div className="rounded-2xl border border-stone-200 px-6 py-12 text-center">
            <h2 className="text-base font-semibold text-stone-900">Belum ada tantangan</h2>
            <p className="mt-2 text-sm text-stone-600">
              Buat tantangan dulu supaya kandidat bisa melamar dan mengirim karya.
            </p>
            <Link
              href="/recruiter/challenges/new"
              className="mt-5 inline-block rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-800"
            >
              Buat tantangan
            </Link>
          </div>
        )}
        {detail.isLoading && <p role="status" className="text-sm text-stone-600">Memuat karya masuk...</p>}
        {detail.error && <LoadError message={detail.error} retry={detail.retry} />}
        {detail.data && (
          <SubmissionReview
            key={detail.data.id}
            challenge={normalizeRecruiterChallenge(detail.data)}
            request={request}
          />
        )}
      </div>
    </section>
  );
}

function SubmissionReview({
  challenge,
  request,
}: {
  challenge: RecruiterChallengeDetail;
  request: ReturnType<typeof getRecruiterApi>;
}) {
  const searchParams = useSearchParams();
  const [items, setItems] = useState(() => listStageSubmissions(challenge.stages));
  const [aiStatuses, setAiStatuses] = useState<Record<string, AiSummaryStatus>>({});
  const selected =
    items.find(({ submission }) => submission.id === searchParams.get("submission")) ??
    items.find(({ submission }) => submission.applicationId === searchParams.get("application")) ??
    items[0];

  function updateSubmissions(update: (submission: RecruiterSubmission) => RecruiterSubmission) {
    setItems((previous) => previous.map((item) => ({ ...item, submission: update(item.submission) })));
  }

  function setAiStatus(submissionId: string, status: AiSummaryStatus) {
    setAiStatuses((previous) => ({ ...previous, [submissionId]: status }));
  }

  async function generateSummary(submissionId: string, regenerate: boolean) {
    setAiStatus(submissionId, "loading");
    try {
      const result = await request<AiSummaryResult>(
        `/api/submissions/${encodeURIComponent(submissionId)}/ai-summary`,
        jsonRequest("POST", { regenerate }),
      );
      if (result.status !== "AVAILABLE") {
        setAiStatus(submissionId, "failed");
        return;
      }

      updateSubmissions((submission) => submission.id === submissionId
        ? { ...submission, aiSummary: result.summary }
        : submission);
      setAiStatus(submissionId, "idle");
    } catch {
      setAiStatus(submissionId, "failed");
    }
  }

  async function saveAssessment(submissionId: string, scores: RecruiterAssessment["scores"]) {
    const { assessment, application } = normalizeAssessmentResult(await request<AssessmentResponse>(
      `/api/submissions/${encodeURIComponent(submissionId)}/assessment`,
      jsonRequest("POST", { scores }),
    ));

    updateSubmissions((submission) => ({
      ...submission,
      assessment: submission.id === submissionId ? assessment : submission.assessment,
      applicationStatus: application && submission.applicationId === application.id
        ? application.status
        : submission.applicationStatus,
    }));
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(17.5rem,29%)_minmax(0,1fr)] xl:gap-10">
      <section aria-label="Daftar karya masuk">
        <h2 className="mb-2 px-4 text-xs text-stone-600">Karya masuk</h2>
        {items.length === 0 && (
          <p className="px-4 text-sm text-stone-600">Belum ada karya masuk untuk tantangan ini.</p>
        )}
        <ul className="-m-1 max-h-80 space-y-1 overflow-y-auto p-1 lg:max-h-none">
          {items.map(({ stage, submission }) => (
            <li key={submission.id}>
              <button
                type="button"
                aria-pressed={submission.id === selected.submission.id}
                onClick={() => saveSelection({ id: challenge.id, submission: submission.id })}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-4 py-3 text-left transition-colors
                  hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900
                  aria-pressed:bg-stone-100"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold wrap-anywhere text-stone-900">
                    {submission.candidate.name}
                  </span>
                  <span className="block text-xs wrap-anywhere text-stone-600">{formatStageLabel(stage)}</span>
                </span>
                <span className="shrink-0"><ReviewBadge submission={submission} /></span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {selected && (
        <article className="min-w-0 space-y-6">
          <header>
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold wrap-anywhere text-stone-900">
                    {selected.submission.candidate.name}
                  </h2>
                  <Badge tone="outline">{formatStageLabel(selected.stage)}</Badge>
                </div>
                <p className="text-sm wrap-anywhere text-stone-600">{selected.submission.candidate.email}</p>
              </div>
              {selected.submission.applicationId && (
                <Link
                  href={`/recruiter/applications/${encodeURIComponent(selected.submission.applicationId)}`}
                  className={`${outlineLinkClassName} px-3 py-1 text-xs font-medium`}
                >
                  Ringkasan hasil penilaian
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              )}
            </div>

            <p className="mt-4 text-xs text-stone-600">Tautan repositori</p>
            <a
              href={selected.submission.repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm wrap-anywhere text-stone-900 underline underline-offset-4"
            >
              {selected.submission.repositoryUrl}
              <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
            </a>

            <p className="mt-3 text-xs text-stone-600">Ringkasan singkat</p>
            <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-stone-900">
              {selected.submission.summary}
            </p>
          </header>

          <AiSummaryPanel
            summary={selected.submission.aiSummary}
            status={aiStatuses[selected.submission.id] ?? "idle"}
            onGenerate={(regenerate) => generateSummary(selected.submission.id, regenerate)}
          />

          <AssessmentForm
            key={selected.submission.id}
            submission={selected.submission}
            stage={selected.stage}
            onSave={(scores) => saveAssessment(selected.submission.id, scores)}
          />
        </article>
      )}
    </div>
  );
}

function ReviewBadge({ submission }: { submission: RecruiterSubmission }) {
  if (needsReassessment(submission)) return <Badge tone="outline">Perlu dinilai ulang</Badge>;
  return submission.assessment
    ? <Badge tone="success">Sudah dinilai</Badge>
    : <Badge>Belum dinilai</Badge>;
}
