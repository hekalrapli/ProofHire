"use client";

import { ArrowRight, ChevronRight, CircleAlert, CircleCheck, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  CandidateBadge as Badge,
  CandidateButton as Button,
} from "@/components/candidate/CandidateControls";
import { applicationBadges } from "@/components/candidate/ProgressTracker";
import LoadError from "@/components/layout/LoadError";
import { jsonRequest } from "@/lib/api-client";
import { formatDateTime, formatScore } from "@/lib/format";
import { getRecruiterApi } from "@/lib/recruiter-api";
import { describeAuditLog, getStageStatus } from "@/lib/recruiter-application";
import { useApiData } from "@/lib/use-api-data";
import type { ApplicationSummary, AuditLog, StageResult } from "@/types/recruiter";
import ReactivateDialog from "./ReactivateDialog";

const stageBadges = {
  LOLOS: { label: "Lolos", tone: "success" },
  TIDAK_LOLOS: { label: "Tidak lolos", tone: "danger" },
  PERLU_DINILAI_ULANG: { label: "Perlu dinilai ulang", tone: "outline" },
  MENUNGGU_PENILAIAN: { label: "Menunggu penilaian", tone: "outline" },
  BELUM_KIRIM: { label: "Belum kirim karya", tone: "outline" },
  TERKUNCI: { label: "Terkunci", tone: "outline" },
  TIDAK_DILANJUTKAN: { label: "Tidak dilanjutkan", tone: "outline" },
} as const;

interface ApplicationReviewProps {
  applicationId: string;
  demo?: boolean;
}

export default function ApplicationReview({ applicationId, demo = false }: ApplicationReviewProps) {
  const request = getRecruiterApi(demo);
  const path = `/api/applications/${encodeURIComponent(applicationId)}`;
  const summary = useApiData<ApplicationSummary>(`${path}/summary`, request);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isReactivated, setIsReactivated] = useState(false);

  async function reactivate(reason: string) {
    await request(`${path}/reactivate`, jsonRequest("POST", { reason }));
    setIsDialogOpen(false);
    setIsReactivated(true);
    summary.retry();
  }

  const { data } = summary;
  const reviewLink = {
    pathname: "/recruiter/challenges",
    query: data && { id: data.challenge.id, application: data.application.id },
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-8 lg:px-12 lg:py-12">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href={reviewLink} className="text-stone-600 hover:text-stone-900 hover:underline hover:underline-offset-4">
              Penilaian karya
            </Link>
          </li>
          <li aria-hidden="true"><ChevronRight className="size-3.5 text-stone-500" /></li>
          <li aria-current="page" className="font-medium text-stone-900">Ringkasan hasil penilaian</li>
        </ol>
      </nav>

      {summary.isLoading && <SummarySkeleton />}
      {summary.error && <LoadError message={summary.error} retry={summary.retry} />}

      {data && (
        <>
          <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
            <div className="min-w-0">
              <h1 className="text-3xl font-normal tracking-tight wrap-anywhere text-stone-900">
                {data.candidate.name}
              </h1>
              <p className="mt-1 text-sm wrap-anywhere text-stone-600">
                {data.challenge.title} · {data.challenge.targetRole}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge tone={applicationBadges[data.application.status].tone}>
                {applicationBadges[data.application.status].label}
              </Badge>
              {data.application.status === "GUGUR" && (
                <Button variant="outline" onClick={() => setIsDialogOpen(true)}>
                  <RotateCcw aria-hidden="true" className="size-4" />
                  Aktifkan kembali
                </Button>
              )}
            </div>
          </header>

          {isReactivated && data.application.status === "BERJALAN" && (
            <div
              role="status"
              className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
            >
              <p className="flex items-start gap-2">
                <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                Lamaran aktif kembali. Karyanya sekarang bisa dinilai ulang.
              </p>
              <Link href={reviewLink} className="inline-flex items-center gap-1 font-medium underline underline-offset-4">
                Nilai ulang
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          )}

          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_min(40%,25rem)] xl:gap-10">
            <section>
              <h2 className="text-lg font-semibold text-stone-900">Hasil per tahap</h2>
              <ol className="mt-4 space-y-3">
                {[...data.stages].sort((a, b) => a.stageNumber - b.stageNumber).map((stage) => (
                  <StageResultCard key={stage.id} stage={stage} application={data.application} />
                ))}
              </ol>
            </section>
            <AuditLogPanel logs={data.auditLogs} />
          </div>
        </>
      )}

      {isDialogOpen && (
        <ReactivateDialog onClose={() => setIsDialogOpen(false)} onConfirm={reactivate} />
      )}
    </section>
  );
}

function StageResultCard({
  stage,
  application,
}: {
  stage: StageResult;
  application: ApplicationSummary["application"];
}) {
  const status = getStageStatus(application, stage);
  const isInactive = status === "TIDAK_DILANJUTKAN" || status === "TERKUNCI";

  return (
    <li className={`rounded-2xl border border-stone-200 p-4 sm:p-5 ${isInactive ? "bg-stone-50" : "bg-white"}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="text-xs text-stone-600">Tahap {stage.stageNumber}</p>
          <h3 className={`text-sm font-semibold wrap-anywhere ${isInactive ? "text-stone-600" : "text-stone-900"}`}>
            {stage.title}
          </h3>
        </div>
        <div
          className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${
            stage.finalScore === null ? "" : "w-full justify-between sm:w-auto sm:justify-end"
          }`}
        >
          {stage.finalScore !== null && (
            <p className="text-xs text-stone-600">
              <span className="text-lg font-medium text-stone-900">{formatScore(stage.finalScore)}</span>
              {" "}/100 · threshold {formatScore(stage.passingThreshold)}
            </p>
          )}
          <Badge tone={stageBadges[status].tone}>{stageBadges[status].label}</Badge>
        </div>
      </div>

      {stage.finalScore !== null && (
        <details open={stage.decision === "TIDAK_LOLOS"} className="mt-3 border-t border-stone-200 pt-3">
          <summary className="cursor-pointer text-xs font-medium text-stone-600 hover:text-stone-900">
            Rincian nilai
          </summary>
          <table className="mt-2 w-full text-left text-sm">
            <thead className="text-xs text-stone-600">
              <tr>
                <th scope="col" className="py-2 pr-3 font-normal">Kriteria</th>
                <th scope="col" className="px-3 py-2 text-right font-normal">Bobot</th>
                <th scope="col" className="px-3 py-2 text-right font-normal">Nilai</th>
                <th scope="col" className="py-2 pl-3 text-right font-normal whitespace-nowrap">Min. score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 border-t border-stone-100 text-stone-900">
              {stage.criteria.map((criterion) => (
                <CriterionRow key={criterion.id} criterion={criterion} />
              ))}
            </tbody>
          </table>
        </details>
      )}
    </li>
  );
}

function CriterionRow({ criterion }: { criterion: StageResult["criteria"][number] }) {
  const { name, weight, score, minScore } = criterion;
  const isBelowMinimum = score !== null && score < minScore;

  return (
    <tr>
      <th scope="row" className="py-2.5 pr-3 font-normal wrap-anywhere">{name}</th>
      <td className="px-3 py-2.5 text-right">{weight}%</td>
      <td className={`px-3 py-2.5 text-right ${isBelowMinimum ? "font-medium text-red-700" : ""}`}>
        <span className="inline-flex items-center gap-1">
          {isBelowMinimum && (
            <>
              <CircleAlert aria-hidden="true" className="size-3.5" />
              <span className="sr-only">Di bawah minimum:</span>
            </>
          )}
          {score ?? "-"}
        </span>
      </td>
      <td className="py-2.5 pl-3 text-right">{minScore}</td>
    </tr>
  );
}

function AuditLogPanel({ logs }: { logs: AuditLog[] }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
      <h2 className="text-base font-semibold text-stone-900">Audit log</h2>
      {logs.length === 0 ? (
        <p className="mt-3 text-sm text-stone-600">Belum ada aktivitas.</p>
      ) : (
        <ol className="mt-1 divide-y divide-stone-200">
          {logs.map((log) => <AuditLogEntry key={log.id} log={log} />)}
        </ol>
      )}
    </section>
  );
}

function AuditLogEntry({ log }: { log: AuditLog }) {
  const { title, from, to } = describeAuditLog(log);

  return (
    <li className="space-y-2 py-4 last:pb-0">
      <div>
        <p className="text-sm font-medium wrap-anywhere text-stone-900">{title}</p>
        <p className="text-xs text-stone-600">
          <time dateTime={log.createdAt}>{formatDateTime(log.createdAt)}</time>
        </p>
      </div>
      <p className="flex flex-wrap items-center gap-1.5">
        <Badge tone="outline">{from}</Badge>
        <ArrowRight aria-hidden="true" className="size-3 text-stone-500" />
        <span className="sr-only">menjadi</span>
        <Badge tone={to === "Gugur" ? "danger" : to === "Diterima" ? "success" : "outline"}>{to}</Badge>
      </p>
      {log.reason && <p className="text-sm wrap-anywhere whitespace-pre-line text-stone-600">{log.reason}</p>}
    </li>
  );
}

function SummarySkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Memuat ringkasan hasil penilaian...</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="h-7 w-56 max-w-full rounded-md bg-stone-100" />
        <div className="mt-2 h-3.5 w-96 max-w-full rounded-md bg-stone-100" />
        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((stage) => (
            <div key={stage} className="flex items-center justify-between rounded-2xl border border-stone-200 p-5">
              <div className="space-y-2">
                <div className="h-3 w-16 rounded bg-stone-100" />
                <div className="h-4 w-36 rounded bg-stone-100" />
              </div>
              <div className="h-5 w-20 rounded-full bg-stone-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
