import { CircleAlert } from "lucide-react";
import { CandidateButton as Button } from "@/components/candidate/CandidateControls";

export default function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-2xl border border-stone-200 bg-white px-6 py-12 text-center"
    >
      <CircleAlert aria-hidden="true" className="size-5 text-stone-900" />
      <p className="mt-2 text-sm font-semibold text-stone-900">Gagal memuat data</p>
      <p className="mt-1 mb-4 text-xs text-stone-600">{message}</p>
      <Button variant="outline" size="sm" onClick={retry}>Coba lagi</Button>
    </div>
  );
}
