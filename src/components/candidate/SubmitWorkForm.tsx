import { CircleAlert, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { CandidateWork } from "@/types/candidate";
import { CandidateButton } from "./CandidateControls";

const labelClassName = "mb-1.5 block text-sm font-medium text-stone-900";
const fieldClassName = `block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900
  placeholder:text-stone-500 focus-visible:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-1
  focus-visible:outline-stone-900 aria-invalid:border-red-600 disabled:bg-stone-50 disabled:text-stone-500`;

interface SubmitWorkFormProps {
  onSubmitWork: (work: CandidateWork) => Promise<void>;
}

export default function SubmitWorkForm({ onSubmitWork }: SubmitWorkFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [invalidFields, setInvalidFields] = useState<Set<keyof CandidateWork>>(new Set());
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;

    setError(null);

    const formData = new FormData(event.currentTarget);
    const repositoryUrl = String(formData.get("repositoryUrl") ?? "").trim();
    const summary = String(formData.get("summary") ?? "").trim();
    const invalid = new Set<keyof CandidateWork>();

    if (!/^https?:\/\//i.test(repositoryUrl) || !URL.canParse(repositoryUrl)) invalid.add("repositoryUrl");
    if (!summary) invalid.add("summary");
    setInvalidFields(invalid);

    if (invalid.size > 0) {
      setError(!repositoryUrl || !summary
        ? "Tautan repositori dan ringkasan singkat wajib diisi."
        : "Masukkan tautan repositori yang valid (https:// atau http://).");
      return;
    }

    setIsLoading(true);

    try {
      await onSubmitWork({ repositoryUrl, summary });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Karya gagal dikirim. Coba lagi.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="mt-3 space-y-3">
      {error && (
        <div
          role="alert"
          id="work-form-error"
          className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form method="post" noValidate onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="repositoryUrl" className={labelClassName}>
            Tautan repositori
          </label>
          <input
            id="repositoryUrl"
            name="repositoryUrl"
            type="url"
            required
            aria-invalid={invalidFields.has("repositoryUrl")}
            aria-describedby={invalidFields.has("repositoryUrl") ? "work-form-error" : undefined}
            placeholder="https://github.com/username/repositori"
            disabled={isLoading}
            className={fieldClassName}
          />
        </div>

        <div>
          <label htmlFor="summary" className={labelClassName}>
            Ringkasan singkat
          </label>
          <textarea
            id="summary"
            name="summary"
            rows={3}
            required
            aria-invalid={invalidFields.has("summary")}
            aria-describedby={invalidFields.has("summary") ? "work-form-error" : undefined}
            placeholder="Jelaskan singkat apa yang kamu bangun"
            disabled={isLoading}
            className={fieldClassName}
          />
        </div>

        <div className="flex justify-end">
          <CandidateButton type="submit" disabled={isLoading}>
            <Send aria-hidden="true" className="size-4" />
            {isLoading ? "Mengirim..." : "Kirim karya"}
          </CandidateButton>
        </div>
      </form>
    </div>
  );
}
