import ProofHireMark from "@/components/layout/ProofHireMark";

export default function ChallengesLoading() {
  return (
    <div role="status" className="mx-auto max-w-7xl px-4 py-6 sm:px-8 lg:px-12 lg:py-12">
      <div className="mb-4 flex items-center gap-2 text-sm text-neutral-600">
        <ProofHireMark className="size-7 text-xs" />
        <span>Memuat daftar tantangan...</span>
      </div>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="mb-2 h-8 w-40 rounded bg-neutral-200" />
        <div className="mb-7 h-4 w-64 max-w-full rounded bg-neutral-100" />
        <div className="grid gap-8 lg:grid-cols-[minmax(13rem,29%)_minmax(0,1fr)] xl:gap-10">
          <div className="space-y-2">
            <div className="h-16 rounded-lg bg-neutral-100" />
            <div className="h-16 rounded-lg bg-neutral-100" />
            <div className="h-16 rounded-lg bg-neutral-100" />
            <div className="h-16 rounded-lg bg-neutral-100" />
          </div>
          <div className="hidden space-y-4 lg:block">
            <div className="h-6 w-2/3 rounded bg-neutral-200" />
            <div className="h-28 rounded-lg bg-neutral-100" />
            <div className="h-52 rounded-2xl bg-neutral-100" />
          </div>
        </div>
      </div>
    </div>
  );
}
