import { CircleAlert, FileText, RotateCcw } from "lucide-react";
import {
  CandidateBadge as Badge,
  CandidateButton as Button,
} from "@/components/candidate/CandidateControls";
import { formatDateTime } from "@/lib/format";
import type { AiSummary } from "@/types/recruiter";

export type AiSummaryStatus = "idle" | "loading" | "failed";

interface AiSummaryPanelProps {
  summary?: AiSummary | null;
  status: AiSummaryStatus;
  onGenerate: (regenerate: boolean) => void;
}

export default function AiSummaryPanel({ summary, status, onGenerate }: AiSummaryPanelProps) {
  const isLoading = status === "loading";
  const canRegenerate = Boolean(summary) || status === "failed";

  return (
    <section aria-label="AI summary" className="rounded-xl border border-stone-200 bg-stone-50 p-4 sm:p-5">
      <div className="flex min-h-7 items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-stone-900">AI summary</h3>
        {!isLoading && (
          <Button variant="outline" size="sm" onClick={() => onGenerate(canRegenerate)}>
            {canRegenerate
              ? <RotateCcw aria-hidden="true" className="size-3.5" />
              : <FileText aria-hidden="true" className="size-3.5" />}
            {canRegenerate ? "Regenerate" : "Generate summary"}
          </Button>
        )}
      </div>

      {isLoading && <SummarySkeleton />}

      {status === "failed" && (
        <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            AI summary tidak tersedia.
            {summary && " Ringkasan di bawah adalah hasil sebelumnya."}
          </span>
        </p>
      )}

      {summary && !isLoading && (
        <div className="mt-3 space-y-4 text-sm text-stone-900">
          <div>
            <h4 className="text-xs text-stone-600">Tech stack</h4>
            {summary.techStack.length > 0 ? (
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {summary.techStack.map((item, index) => (
                  <li key={`${item}-${index}`} className="wrap-anywhere">
                    <Badge tone="outline">{item}</Badge>
                  </li>
                ))}
              </ul>
            ) : <EmptyList />}
          </div>
          <SummaryList title="Claimed features" items={summary.claimedFeatures} />
          <SummaryList title="Perlu diverifikasi" items={summary.needsVerification} />
          <p className="text-xs text-stone-600">
            Dibuat <time dateTime={summary.generatedAt}>{formatDateTime(summary.generatedAt)}</time>
          </p>
        </div>
      )}
    </section>
  );
}

function SummaryList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h4 className="text-xs text-stone-600">{title}</h4>
      {items.length > 0 ? (
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          {items.map((item, index) => (
            <li key={`${item}-${index}`} className="wrap-anywhere">{item}</li>
          ))}
        </ul>
      ) : <EmptyList />}
    </div>
  );
}

function EmptyList() {
  return <p className="mt-1 text-stone-600">Tidak ditemukan.</p>;
}

function SummarySkeleton() {
  return (
    <div role="status" className="mt-2">
      <p className="text-xs text-stone-600">Generating summary...</p>
      <div aria-hidden="true" className="mt-4 motion-safe:animate-pulse">
        <div className="h-2.5 w-20 rounded bg-stone-200" />
        <div className="mt-2.5 flex gap-1.5">
          <div className="h-5 w-10 rounded-full bg-stone-200" />
          <div className="h-5 w-14 rounded-full bg-stone-200" />
          <div className="h-5 w-20 rounded-full bg-stone-200" />
        </div>
        <div className="mt-5 h-2.5 w-28 rounded bg-stone-200" />
        <div className="mt-2.5 space-y-2">
          <div className="h-3 w-4/5 rounded bg-stone-200" />
          <div className="h-3 w-3/5 rounded bg-stone-200" />
          <div className="h-3 w-2/3 rounded bg-stone-200" />
        </div>
      </div>
    </div>
  );
}
