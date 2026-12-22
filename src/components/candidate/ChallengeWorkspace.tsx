"use client";

import { ArrowLeft, CircleAlert } from "lucide-react";
import Link from "next/link";
import { postApi } from "@/lib/api-client";
import { normalizeCandidateChallenge } from "@/lib/candidate-progress";
import {
  applyToMockChallenge,
  getMockChallenge,
  listMockChallenges,
  submitMockWork,
} from "@/lib/mock/candidate-challenges";
import { useApiData } from "@/lib/use-api-data";
import type {
  CandidateChallengeItem,
  CandidateChallengeResponse,
  CandidateWork,
} from "@/types/candidate";
import { CandidateBadge, CandidateButton } from "./CandidateControls";
import ChallengeDetail from "./ChallengeDetail";
import { applicationBadges } from "./ProgressTracker";

interface ChallengeWorkspaceProps {
  requestedId?: string;
  demo?: boolean;
}

const listBadges = {
  ...applicationBadges,
  NOT_APPLIED: { label: "Belum melamar", tone: "outline" },
  APPLIED: { label: "Sudah melamar", tone: "neutral" },
  SUBMITTED: { label: "Karya terkirim", tone: "success" },
} as const;

export default function ChallengeWorkspace({
  requestedId,
  demo = false,
}: ChallengeWorkspaceProps) {
  const isDemo = process.env.NODE_ENV === "development" && demo;
  const list = useApiData<CandidateChallengeItem[]>("/api/challenges", isDemo ? listMockChallenges : undefined);
  const challenges = list.data ?? [];
  const selectedId = requestedId ?? challenges[0]?.id;
  const detail = useApiData<CandidateChallengeResponse>(
    selectedId ? `/api/challenges/${encodeURIComponent(selectedId)}` : null,
    isDemo ? getMockChallenge : undefined,
  );
  const isListPage = requestedId === undefined;
  const challenge = detail.data && normalizeCandidateChallenge(detail.data);

  function refreshProgress() {
    list.retry();
    detail.retry();
  }

  async function applyToChallenge(id: string) {
    if (isDemo) {
      await applyToMockChallenge(id);
    } else {
      await postApi(`/api/challenges/${encodeURIComponent(id)}/applications`);
    }
    refreshProgress();
  }

  async function submitWork(id: string, work: CandidateWork) {
    if (isDemo) {
      await submitMockWork(id, work);
    } else {
      await postApi(`/api/challenges/${encodeURIComponent(id)}/submissions`, work);
    }
    refreshProgress();
  }

  const activeStyle = isListPage ? "lg:bg-stone-100" : "bg-stone-100";
  const listColumnClass = isListPage ? "min-w-0" : "hidden min-w-0 lg:block";
  const detailColumnClass = isListPage ? "hidden min-w-0 lg:block" : "min-w-0";

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-8 lg:px-12 lg:py-12">
      <header className="mb-7">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-normal tracking-tight text-neutral-900">
            Tantangan
          </h1>
          {isDemo && <CandidateBadge tone="outline">Data mock · lokal</CandidateBadge>}
        </div>
        <p className="mt-1 text-sm text-neutral-600">
          Pilih tantangan, lamar, lalu kirim karyamu.
        </p>
      </header>

      {!isListPage && (
        <Link
          href="/candidate/challenges"
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-neutral-600 hover:text-neutral-900 lg:hidden"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Semua tantangan
        </Link>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(13rem,29%)_minmax(0,1fr)] xl:gap-10">
        <nav aria-label="Daftar tantangan" className={listColumnClass}>
          {list.isLoading ? (
            <div role="status">
              <span className="sr-only">Memuat daftar tantangan...</span>
              <div aria-hidden="true" className="space-y-2 motion-safe:animate-pulse">
                <div className="h-16 rounded-lg bg-stone-100" />
                <div className="h-16 rounded-lg bg-stone-100" />
                <div className="h-16 rounded-lg bg-stone-100" />
              </div>
            </div>
          ) : list.error ? (
            <CandidateLoadError title="Tantangan gagal dimuat" message={list.error} retry={list.retry} />
          ) : challenges.length === 0 ? (
            <p className="text-sm text-neutral-600">Belum ada tantangan yang tersedia.</p>
          ) : (
            <ul className="space-y-1">
              {challenges.map((item) => {
                const isActive = item.id === selectedId;
                const badge = listBadges[item.applicationStatus ?? "NOT_APPLIED"];

                return (
                  <li key={item.id}>
                    <Link
                      href={{
                        pathname: "/candidate/challenges",
                        query: { id: item.id },
                      }}
                      aria-current={isActive && !isListPage ? "page" : undefined}
                      className={`block rounded-lg px-4 py-3 transition-colors
                        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900
                        ${isActive ? activeStyle : "hover:bg-stone-50"}`}
                    >
                      <p className="text-sm font-semibold text-neutral-900">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-600">
                        {item.targetRole}
                      </p>
                      <div className="mt-1">
                        <CandidateBadge tone={badge.tone}>{badge.label}</CandidateBadge>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>

        <div className={detailColumnClass}>
          {detail.isLoading && <ProgressSkeleton />}
          {detail.error && (
            <CandidateLoadError title="Gagal memuat progress" message={detail.error} retry={detail.retry} />
          )}
          {challenge && (
            <ChallengeDetail
              key={challenge.id}
              challenge={challenge}
              onApply={() => applyToChallenge(challenge.id)}
              onSubmitWork={(work) => submitWork(challenge.id, work)}
            />
          )}
        </div>
      </div>
    </section>
  );
}

function ProgressSkeleton() {
  return (
    <div role="status" className="rounded-2xl border border-stone-200 p-4 sm:p-6">
      <span className="sr-only">Memuat progress lamaran...</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="h-4 w-28 rounded-md bg-stone-100" />
        <div className="mt-2 h-3 w-52 max-w-full rounded-md bg-stone-100" />
        <div className="mt-5 space-y-3">
          {[1, 2, 3].map((stage) => (
            <div key={stage} className="flex items-center gap-3">
              <div className="size-5 rounded-full bg-stone-100" />
              <div className="space-y-1.5">
                <div className="h-2 w-12 rounded bg-stone-100" />
                <div className="h-3 w-24 rounded bg-stone-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CandidateLoadError({
  title,
  message,
  retry,
}: {
  title: string;
  message: string;
  retry: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-10 text-center">
      <CircleAlert aria-hidden="true" className="size-5 text-stone-600" />
      <p className="text-sm font-semibold text-stone-900">{title}</p>
      <p className="mb-1 text-xs text-stone-600">{message}</p>
      <CandidateButton variant="outline" size="sm" onClick={retry}>Coba lagi</CandidateButton>
    </div>
  );
}
