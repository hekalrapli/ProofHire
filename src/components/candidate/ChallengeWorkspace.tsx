"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import LoadError from "@/components/layout/LoadError";
import { useApiData } from "@/lib/use-api-data";
import type {
  CandidateChallengeDetail,
  CandidateChallengeItem,
  CandidateChallengeProgress,
} from "@/types/candidate";
import ChallengeDetail from "./ChallengeDetail";

interface ChallengeWorkspaceProps {
  requestedId?: string;
}

export default function ChallengeWorkspace({
  requestedId,
}: ChallengeWorkspaceProps) {
  const list = useApiData<CandidateChallengeItem[]>("/api/challenges");
  const challenges = list.data ?? [];
  const selectedId = requestedId ?? challenges[0]?.id;
  const detail = useApiData<CandidateChallengeDetail>(
    selectedId ? `/api/challenges/${encodeURIComponent(selectedId)}` : null,
  );
  const challenge = detail.data;
  const isListPage = requestedId === undefined;
  const [progressById, setProgressById] = useState<
    Partial<Record<string, CandidateChallengeProgress>>
  >({});

  function saveProgress(id: string, nextProgress: CandidateChallengeProgress) {
    setProgressById((previous) => {
      const current = previous[id];
      if (current?.submission) return previous;
      if (current?.application && !nextProgress.submission) return previous;

      return { ...previous, [id]: nextProgress };
    });
  }

  const progress = challenge && progressById[challenge.id];
  const selectedChallenge = challenge && {
    ...challenge,
    application: challenge.application ?? progress?.application ?? null,
    submission: challenge.submission ?? progress?.submission ?? null,
  };
  const activeStyle = isListPage ? "lg:bg-neutral-100" : "bg-neutral-100";
  const listColumnClass = isListPage ? "min-w-0" : "hidden min-w-0 lg:block";
  const detailColumnClass = isListPage ? "hidden min-w-0 lg:block" : "min-w-0";

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-8 lg:px-12 lg:py-12">
      <header className="mb-7">
        <h1 className="text-3xl font-normal tracking-tight text-neutral-900">
          Tantangan
        </h1>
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
            <p role="status" className="text-sm text-neutral-600">Memuat daftar tantangan...</p>
          ) : list.error ? (
            <LoadError message={list.error} retry={list.retry} />
          ) : challenges.length === 0 ? (
            <p className="text-sm text-neutral-600">Belum ada tantangan yang tersedia.</p>
          ) : (
            <ul className="space-y-1">
              {challenges.map((item) => {
                const isActive = item.id === selectedId;
                const progress = progressById[item.id];
                let status = item.applicationStatus;

                if (progress?.submission) {
                  status = "SUBMITTED";
                } else if (progress?.application && status === "NOT_APPLIED") {
                  status = "APPLIED";
                }

                return (
                  <li key={item.id}>
                    <Link
                      href={{
                        pathname: "/candidate/challenges",
                        query: { id: item.id },
                      }}
                      aria-current={isActive && !isListPage ? "page" : undefined}
                      className={`block rounded-lg px-4 py-3 transition-colors hover:bg-neutral-50 ${
                        isActive ? activeStyle : ""
                      }`}
                    >
                      <p className="text-sm font-semibold text-neutral-900">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-600">
                        {item.targetRole}
                      </p>
                      {status === "NOT_APPLIED" && (
                        <span className="mt-1 inline-block rounded-full py-0.5 text-xs text-neutral-600">
                          Belum melamar
                        </span>
                      )}
                      {status === "APPLIED" && (
                        <span className="mt-1 inline-block rounded-full bg-neutral-200/70 px-2 py-0.5 text-xs text-neutral-700">
                          Sudah melamar
                        </span>
                      )}
                      {status === "SUBMITTED" && (
                        <span className="mt-1 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
                          Karya terkirim
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>

        <div className={detailColumnClass}>
          {detail.isLoading && <p role="status" className="text-sm text-neutral-600">Memuat detail tantangan...</p>}
          {detail.error && <LoadError message={detail.error} retry={detail.retry} />}
          {selectedChallenge && (
            <ChallengeDetail
              key={selectedChallenge.id}
              challenge={selectedChallenge}
              onProgressChange={(progress) =>
                saveProgress(selectedChallenge.id, progress)
              }
            />
          )}
        </div>
      </div>
    </section>
  );
}
