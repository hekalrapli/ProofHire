import { CircleAlert } from "lucide-react";
import { useState } from "react";
import type { CandidateChallengeDetail, CandidateWork } from "@/types/candidate";
import { CandidateButton } from "./CandidateControls";
import ProgressTracker from "./ProgressTracker";

interface ChallengeDetailProps {
  challenge: CandidateChallengeDetail;
  onApply: () => Promise<void>;
  onSubmitWork: (work: CandidateWork) => Promise<void>;
}

export default function ChallengeDetail({
  challenge,
  onApply,
  onSubmitWork,
}: ChallengeDetailProps) {
  const { title, targetRole, description, stages, application } = challenge;
  const orderedStages = [...stages].sort((a, b) => a.stageNumber - b.stageNumber);
  const stage = application
    ? orderedStages.find(({ stageNumber }) => stageNumber === application.currentStageNumber)
    : orderedStages[0];

  return (
    <article className="space-y-5">
      <header>
        <h2 className="text-lg font-semibold text-stone-900">{title}</h2>
        <p className="mt-2 text-xs text-stone-500">Posisi yang dituju</p>
        <p className="text-sm text-stone-900">{targetRole}</p>
      </header>

      {application && (
        <ProgressTracker
          application={application}
          stages={orderedStages}
          onSubmitWork={onSubmitWork}
        />
      )}

      <section>
        <h3 className="text-xs font-semibold text-stone-900">Deskripsi</h3>
        <p className="mt-1 text-sm leading-relaxed text-stone-600">{description}</p>
      </section>

      {stage && (!application || !stage.isLocked) && (
        <section>
          <h3 className="text-xs font-semibold text-stone-900">Instruksi tugas</h3>
          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-stone-600">
            {stage.instructions}
          </p>
        </section>
      )}

      {!application && <ApplyCard onApply={onApply} />}
    </article>
  );
}

function ApplyCard({ onApply }: { onApply: () => Promise<void> }) {
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleApply() {
    if (isApplying) return;

    setError(null);
    setIsApplying(true);

    try {
      await onApply();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Gagal melamar tantangan. Coba lagi.");
    } finally {
      setIsApplying(false);
    }
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-6">
      <h3 className="text-base font-semibold text-stone-900">Lamar tantangan</h3>
      <p className="mt-1 text-sm text-stone-600">
        Lamar terlebih dahulu untuk dapat mengirim karya. Setiap tantangan hanya
        dapat dilamar satu kali.
      </p>

      {error && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}

      <div className="mt-4">
        <CandidateButton onClick={handleApply} disabled={isApplying}>
          {isApplying ? "Melamar..." : "Lamar tantangan"}
        </CandidateButton>
      </div>
    </section>
  );
}
