import { CircleAlert, GitBranch, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { CandidateWork } from "@/types/candidate";

const HTTP_URL_PATTERN = /^https?:\/\/.+/i;
const labelClassName = "mb-1.5 block text-sm font-medium text-neutral-800";
const fieldClassName = `w-full rounded-lg border border-neutral-300 text-sm text-neutral-900
  placeholder:text-neutral-500 focus:border-neutral-900 focus:outline-none
  disabled:bg-neutral-50 disabled:text-neutral-500`;

interface SubmitWorkFormProps {
  onSubmitWork: (work: CandidateWork) => Promise<void>;
}

export default function SubmitWorkForm({ onSubmitWork }: SubmitWorkFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;

    setError(null);

    const formData = new FormData(event.currentTarget);
    const repositoryUrl = String(formData.get("repositoryUrl") ?? "").trim();
    const summary = String(formData.get("summary") ?? "").trim();

    if (!repositoryUrl || !summary) {
      setError("Tautan repositori dan ringkasan singkat wajib diisi.");
      return;
    }

    if (!HTTP_URL_PATTERN.test(repositoryUrl)) {
      setError("Tautan repositori wajib diawali https:// atau http://.");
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
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
      <h3 className="text-base font-semibold text-neutral-900">Kirim karya</h3>
      <p className="mt-1 text-sm text-neutral-600">
        Kamu sudah melamar tantangan ini. Kirim tautan repositori dan ringkasan
        singkat karyamu.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form method="post" onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="repositoryUrl" className={labelClassName}>
            Tautan repositori
          </label>
          <div className="relative">
            <GitBranch
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-500"
            />
            <input
              id="repositoryUrl"
              name="repositoryUrl"
              type="url"
              required
              placeholder="https://github.com/username/nama-repo"
              disabled={isLoading}
              className={`${fieldClassName} py-2 pr-3 pl-9`}
            />
          </div>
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
            placeholder="Jelaskan arsitektur, teknologi, dan fitur utama yang kamu bangun..."
            disabled={isLoading}
            className={`${fieldClassName} block px-3 py-2`}
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5
              text-sm font-medium text-white transition hover:bg-neutral-800
              disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send aria-hidden="true" className="size-4" />
            {isLoading ? "Mengirim..." : "Kirim karya"}
          </button>
        </div>
      </form>
    </div>
  );
}
