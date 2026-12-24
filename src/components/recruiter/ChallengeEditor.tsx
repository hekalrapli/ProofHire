"use client";

import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CandidateButton as Button } from "@/components/candidate/CandidateControls";
import LoadError from "@/components/layout/LoadError";
import { jsonRequest } from "@/lib/api-client";
import { getRecruiterApi } from "@/lib/recruiter-api";
import { normalizeRecruiterChallenge } from "@/lib/recruiter-challenge";
import { useApiData } from "@/lib/use-api-data";
import type { ChallengePayload, RecruiterChallengeResponse } from "@/types/recruiter";
import ChallengeForm from "./ChallengeForm";

interface SavedChallenge {
  id: string;
  title: string;
  stageCount: number;
}

export default function ChallengeEditor({
  challengeId,
  demo = false,
}: {
  challengeId?: string;
  demo?: boolean;
}) {
  const request = getRecruiterApi(demo);
  const path = challengeId ? `/api/challenges/${encodeURIComponent(challengeId)}` : null;
  const detail = useApiData<RecruiterChallengeResponse>(path, request);
  const [saved, setSaved] = useState<SavedChallenge | null>(null);

  async function save(payload: ChallengePayload) {
    const { id } = await request<{ id: string }>(
      path ?? "/api/challenges",
      jsonRequest(path ? "PATCH" : "POST", payload),
    );
    setSaved({ id: challengeId ?? id, title: payload.title, stageCount: payload.stages.length });
  }

  function openForm() {
    setSaved(null);
    // Tahap baru sudah punya id dari server, jadi datanya diambil ulang sebelum diubah lagi.
    detail.retry();
  }

  if (saved) {
    return (
      <div role="status" className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
          <CircleCheck aria-hidden="true" className="size-4 text-green-700" />
          {challengeId ? "Perubahan tersimpan" : "Tantangan tersimpan"}
        </h2>
        <p className="mt-1 text-sm wrap-anywhere text-stone-600">
          {saved.title} sudah tersimpan dengan {saved.stageCount} tahap seleksi
          {challengeId ? "." : " dan sekarang bisa dilamar kandidat."}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href={{ pathname: "/recruiter/challenges", query: { id: saved.id } }}
            className="rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white transition-colors
              hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
          >
            Buka penilaian karya
          </Link>
          <Button variant="outline" onClick={openForm}>
            {challengeId ? "Ubah lagi" : "Buat tantangan lain"}
          </Button>
        </div>
      </div>
    );
  }

  if (detail.isLoading) {
    return <p role="status" className="text-sm text-stone-600">Memuat tantangan...</p>;
  }
  if (detail.error) return <LoadError message={detail.error} retry={detail.retry} />;

  return (
    <ChallengeForm
      challenge={detail.data && normalizeRecruiterChallenge(detail.data)}
      submitLabel={challengeId ? "Simpan perubahan" : "Simpan tantangan"}
      onSave={save}
    />
  );
}
