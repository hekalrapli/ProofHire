import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import ChallengeEditor from "@/components/recruiter/ChallengeEditor";
import { recruiterPreviewEnabled } from "@/lib/recruiter-preview";

export default async function EditChallengePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <section className="mx-auto max-w-3xl px-4 py-6 sm:px-8 lg:py-12">
      <Link
        href={{ pathname: "/recruiter/challenges", query: { id } }}
        className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Penilaian karya
      </Link>
      <header className="mb-8">
        <h1 className="text-3xl font-normal tracking-tight text-neutral-900">
          Ubah tantangan
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Rubrik tahap yang sudah dinilai dan urutan tahap yang sudah dilewati kandidat tidak bisa diubah.
        </p>
      </header>

      <ChallengeEditor key={id} challengeId={id} demo={recruiterPreviewEnabled} />
    </section>
  );
}
