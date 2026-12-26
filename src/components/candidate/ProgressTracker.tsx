import { Check, LockKeyhole, X } from "lucide-react";
import { canSubmitWork } from "@/lib/candidate-progress";
import type { CandidateApplication, CandidateStage, CandidateWork } from "@/types/candidate";
import { CandidateBadge } from "./CandidateControls";
import SubmitWorkForm from "./SubmitWorkForm";

export const applicationBadges = {
  BERJALAN: { label: "Berjalan", tone: "neutral" },
  GUGUR: { label: "Gugur", tone: "danger" },
  DITERIMA: { label: "Diterima", tone: "success" },
} as const;

const stageBadges = {
  LOLOS: { label: "Lolos", tone: "success" },
  TIDAK_LOLOS: { label: "Tidak lolos", tone: "danger" },
  MENUNGGU_PENILAIAN: { label: "Menunggu penilaian", tone: "outline" },
  BELUM_KIRIM: { label: "Belum kirim karya", tone: "outline" },
  TERKUNCI: { label: "Terkunci", tone: "outline" },
  TIDAK_DILANJUTKAN: { label: "Tidak dilanjutkan", tone: "outline" },
  DINILAI: { label: "Dinilai", tone: "outline" },
} as const;

const submittedDate = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export default function ProgressTracker({
  application,
  stages,
  onSubmitWork,
}: {
  application: CandidateApplication;
  stages: CandidateStage[];
  onSubmitWork: (work: CandidateWork) => Promise<void>;
}) {
  const status = applicationBadges[application.status];

  return (
    <section aria-label="Progres lamaran" className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-stone-900">Progress</h3>
          <p className="mt-1 text-sm text-stone-600">
            Tahap {application.currentStageNumber} dari {application.totalStages}
          </p>
        </div>
        <CandidateBadge tone={status.tone}>{status.label}</CandidateBadge>
      </header>

      <ol className="mt-5 space-y-0">
        {stages.map((stage) => (
          <TrackerStage
            key={stage.id}
            stage={stage}
            application={application}
            onSubmitWork={onSubmitWork}
          />
        ))}
      </ol>
    </section>
  );
}

function TrackerStage({
  stage,
  application,
  onSubmitWork,
}: {
  stage: CandidateStage;
  application: CandidateApplication;
  onSubmitWork: (work: CandidateWork) => Promise<void>;
}) {
  const isActive = application.status === "BERJALAN" &&
    stage.stageNumber === application.currentStageNumber;
  const discontinued = application.status === "GUGUR" &&
    stage.stageNumber > application.currentStageNumber;
  const isLocked = discontinued || stage.isLocked;
  const status = discontinued ? "TIDAK_DILANJUTKAN" :
    stage.decision ?? (isLocked ? "TERKUNCI" : stage.progressStatus);
  const badge = stageBadges[status];
  const { submission } = stage;

  let markerStyle = "border-stone-900 bg-white text-stone-900";
  let marker = <>{stage.stageNumber}</>;
  if (status === "LOLOS") {
    markerStyle = "border-stone-900 bg-stone-900 text-white";
    marker = <Check className="size-3" />;
  } else if (status === "TIDAK_LOLOS") {
    markerStyle = "border-red-200 bg-red-50 text-red-700";
    marker = <X className="size-3" />;
  } else if (isLocked) {
    markerStyle = "border-transparent bg-stone-100 text-stone-500";
    marker = <LockKeyhole className="size-3" />;
  }

  return (
    <li
      aria-current={isActive ? "step" : undefined}
      className={`relative grid grid-cols-[1.375rem_minmax(0,1fr)] gap-x-3 pb-6 last:pb-0
        after:absolute after:top-6 after:bottom-0 after:left-[10px] after:w-px after:content-['']
        last:after:hidden ${status === "LOLOS" ? "after:bg-stone-900" : "after:bg-stone-200"}`}
    >
      <span aria-hidden="true" className={`flex size-[1.375rem] items-center justify-center rounded-full border text-xs ${markerStyle}`}>
        {marker}
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-stone-500">Tahap {stage.stageNumber}</p>
            <h4 className={`text-sm font-medium wrap-anywhere ${isLocked ? "text-stone-500" : "text-stone-900"}`}>
              {stage.title}
            </h4>
          </div>
          <CandidateBadge tone={badge.tone}>{badge.label}</CandidateBadge>
        </div>

        {canSubmitWork(application, stage) && <SubmitWorkForm onSubmitWork={onSubmitWork} />}

        {!isLocked && status === "MENUNGGU_PENILAIAN" && submission && (
          <details className="mt-2 text-sm text-stone-600">
            <summary className="cursor-pointer">
              Karya terkirim <time dateTime={submission.submittedAt}>{submittedDate.format(new Date(submission.submittedAt))}</time>
            </summary>
            <dl className="mt-2 space-y-2 rounded-lg border border-stone-200 p-3">
              <div>
                <dt className="text-xs text-stone-500">Tautan repositori</dt>
                <dd className="wrap-anywhere">
                  {/^https?:\/\//i.test(submission.repositoryUrl) ? (
                    <a
                      href={submission.repositoryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline-offset-4 hover:underline"
                    >
                      {submission.repositoryUrl}
                    </a>
                  ) : submission.repositoryUrl}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Ringkasan singkat</dt>
                <dd className="wrap-anywhere whitespace-pre-line">{submission.summary}</dd>
              </div>
            </dl>
          </details>
        )}

        {stage.decision && stage.feedback.length > 0 && (
          <div className="mt-2 rounded-xl border border-stone-200 bg-stone-50 p-3 sm:p-4">
            <p className="text-xs font-medium text-stone-700">Feedback</p>
            <dl className="mt-2 space-y-2 text-sm">
              {stage.feedback.map(({ dimension, rating }, index) => (
                <div key={`${dimension}-${index}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:gap-4">
                  <dt className="wrap-anywhere text-stone-600">{dimension}</dt>
                  <dd className="text-right font-medium text-stone-900">{rating}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </li>
  );
}
