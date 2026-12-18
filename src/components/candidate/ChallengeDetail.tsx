import { CircleCheck } from "lucide-react";
import { useState } from "react";
import { postApi } from "@/lib/api-client";
import type {
  CandidateChallengeDetail,
  CandidateChallengeProgress,
  CandidateWork,
} from "@/types/candidate";
import SubmitWorkForm from "./SubmitWorkForm";

interface ChallengeDetailProps {
  challenge: CandidateChallengeDetail;
  onProgressChange: (progress: CandidateChallengeProgress) => void;
}

export default function ChallengeDetail({
  challenge,
  onProgressChange,
}: ChallengeDetailProps) {
  const { id, title, targetRole, description, stage, application, submission } =
    challenge;
  const challengePath = `/api/challenges/${encodeURIComponent(id)}`;

  async function handleSubmitWork(work: CandidateWork) {
    const submission = await postApi<NonNullable<CandidateChallengeProgress["submission"]>>(
      `${challengePath}/submissions`,
      work,
    );
    onProgressChange({ application, submission });
  }

  let actionCard;

  if (submission) {
    actionCard = <SubmittedCard work={submission} />;
  } else if (application) {
    actionCard = <SubmitWorkForm onSubmitWork={handleSubmitWork} />;
  } else {
    actionCard = <ApplyCard challengePath={challengePath} onProgressChange={onProgressChange} />;
  }

  return (
    <article className="space-y-4">
      <header>
        <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>
        <p className="mt-2 text-xs text-neutral-500">Posisi yang dituju</p>
        <p className="text-sm text-neutral-900">{targetRole}</p>
      </header>

      <section>
        <h3 className="text-xs font-semibold text-neutral-900">Deskripsi</h3>
        <p className="mt-1 text-sm leading-relaxed text-neutral-600">{description}</p>
      </section>

      <section>
        <h3 className="text-xs font-semibold text-neutral-900">Instruksi tugas</h3>
        <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-neutral-600">
          {stage.instructions}
        </p>
      </section>

      {actionCard}
    </article>
  );
}

function ApplyCard({
  challengePath,
  onProgressChange,
}: {
  challengePath: string;
  onProgressChange: (progress: CandidateChallengeProgress) => void;
}) {
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleApply() {
    if (isApplying) return;

    setError(null);
    setIsApplying(true);

    try {
      const application = await postApi<NonNullable<CandidateChallengeProgress["application"]>>(
        `${challengePath}/applications`,
      );
      onProgressChange({ application, submission: null });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Gagal melamar tantangan. Coba lagi.");
    } finally {
      setIsApplying(false);
    }
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
      <h3 className="text-base font-semibold text-neutral-900">Lamar tantangan</h3>
      <p className="mt-1 text-sm text-neutral-600">
        Lamar terlebih dahulu untuk dapat mengirim karya. Setiap tantangan hanya
        dapat dilamar satu kali.
      </p>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={isApplying}
        onClick={handleApply}
        className="mt-5 rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white
          transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isApplying ? "Melamar..." : "Lamar tantangan"}
      </button>
    </div>
  );
}

function SubmittedCard({ work }: { work: CandidateWork }) {
  const { repositoryUrl, summary } = work;

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
      <h3 className="flex items-center gap-2 text-base font-semibold text-neutral-900">
        <CircleCheck aria-hidden="true" className="size-4 text-green-700" />
        Karya terkirim
      </h3>
      <p className="mt-1 text-sm text-neutral-600">
        Karyamu sudah diterima dan akan dinilai oleh recruiter.
      </p>

      <dl className="mt-5 space-y-4">
        <div>
          <dt className="text-xs text-neutral-500">Tautan repositori</dt>
          <dd>
            <a
              href={repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 block text-sm wrap-anywhere text-neutral-900 underline-offset-4 hover:underline"
            >
              {repositoryUrl}
            </a>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500">Ringkasan singkat</dt>
          <dd className="mt-1 text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-neutral-900">
            {summary}
          </dd>
        </div>
      </dl>
    </div>
  );
}
