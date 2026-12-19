import AssessmentWorkspace from "@/components/recruiter/AssessmentWorkspace";

export default async function RecruiterAssessmentPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  const { id } = await searchParams;

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-8 lg:px-12 lg:py-12">
      <header>
        <h1 className="text-3xl font-normal tracking-tight text-neutral-900">
          Penilaian karya
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Nilai karya kandidat yang masuk pada tantanganmu.
        </p>
      </header>
      <AssessmentWorkspace initialChallengeId={typeof id === "string" ? id : undefined} />
    </section>
  );
}
