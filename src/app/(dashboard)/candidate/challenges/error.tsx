"use client";

import { CircleAlert } from "lucide-react";

export default function ChallengesError({ retry }: { retry: () => void }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 lg:px-12 lg:py-12">
      <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-white px-6 py-12 text-center">
        <CircleAlert aria-hidden="true" className="size-6 text-neutral-600" />
        <h2 className="mt-3 text-base font-semibold text-neutral-900">
          Tantangan gagal dimuat
        </h2>
        <p className="mt-2 text-sm text-neutral-600">
          Terjadi kesalahan saat mengambil data.
        </p>
        <button
          type="button"
          onClick={retry}
          className="mt-5 rounded-full border border-neutral-300 bg-white px-4 py-1.5 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50"
        >
          Coba lagi
        </button>
      </div>
    </div>
  );
}
