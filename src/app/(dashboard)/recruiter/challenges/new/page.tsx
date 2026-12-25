import ChallengeEditor from "@/components/recruiter/ChallengeEditor";
import { recruiterPreviewEnabled } from "@/lib/recruiter-preview";

export default function CreateChallengePage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-6 sm:px-8 lg:py-12">
      <header className="mb-8">
        <h1 className="text-3xl font-normal tracking-tight text-neutral-900">
          Buat tantangan
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Kandidat dapat melihat tantangan setelah disimpan. Hanya kamu yang dapat menilai karya yang masuk.
        </p>
      </header>

      <ChallengeEditor demo={recruiterPreviewEnabled} />
    </section>
  );
}
