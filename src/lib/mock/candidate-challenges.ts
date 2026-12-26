import { canSubmitWork } from "@/lib/candidate-progress";
import type {
  ApplicationStatus,
  CandidateChallengeDetail,
  CandidateChallengeItem,
  CandidateStage,
  CandidateWork,
} from "@/types/candidate";

const exampleSubmission = {
  id: "demo-kiriman",
  repositoryUrl: "https://github.com/example/medika-queue-api",
  summary: "API antrean pasien dengan validasi input, transaksi PostgreSQL, dan pengujian otomatis.",
  submittedAt: "2026-12-21T09:00:00+07:00",
};

const exampleFeedback: CandidateStage["feedback"] = [
  { dimension: "Fungsionalitas & Spesifikasi", rating: "Sangat baik" },
  { dimension: "Kualitas & Struktur Kode", rating: "Baik" },
  { dimension: "Desain Skema Data & API", rating: "Baik" },
  { dimension: "Pengujian & Dokumentasi", rating: "Cukup" },
];

function createChallenge({
  id,
  title,
  targetRole,
  description,
  status,
  currentStageNumber = 1,
  hasSubmission = false,
}: Pick<CandidateChallengeDetail, "id" | "title" | "targetRole" | "description"> & {
  status: ApplicationStatus | null;
  currentStageNumber?: number;
  hasSubmission?: boolean;
}): CandidateChallengeDetail {
  const instructions = [
    { title: "Penyaringan", instructions: "Jelaskan pendekatan, arsitektur, dan asumsi proyek." },
    { title: "Teknis", instructions: "Bangun solusi yang bisa dijalankan secara lokal. Sertakan pengujian dan README." },
    { title: "Final", instructions: "Dokumentasikan keputusan teknis dan demonstrasikan fitur utama." },
  ];

  return {
    id,
    title,
    targetRole,
    description,
    application: status && {
      id: `lamaran-${id}`,
      status,
      currentStageNumber,
      totalStages: instructions.length,
    },
    stages: instructions.map((info, index) => {
      const stageNumber = index + 1;
      const isCurrent = stageNumber === currentStageNumber;
      const assessed = !!status && (stageNumber < currentStageNumber || (isCurrent && status !== "BERJALAN"));
      const rejected = isCurrent && status === "GUGUR";
      const submitted = assessed || (isCurrent && hasSubmission);

      return {
        ...info,
        id: `${id}-${stageNumber}`,
        stageNumber,
        progressStatus: assessed ? "DINILAI" : submitted ? "MENUNGGU_PENILAIAN" : "BELUM_KIRIM",
        decision: assessed ? (rejected ? "TIDAK_LOLOS" : "LOLOS") : null,
        isLocked: !status || stageNumber > currentStageNumber,
        submission: submitted ? exampleSubmission : null,
        feedback: assessed ? exampleFeedback : [],
      };
    }),
  };
}

const challenges = [
  createChallenge({
    id: "mock-antrean-klinik",
    title: "REST API Layanan Antrean Klinik",
    targetRole: "Backend Engineer (Entry Level)",
    description: "Klinik mitra melayani 400+ pasien per hari. Bangun layanan untuk mengelola antrean pasien secara terstruktur.",
    status: "BERJALAN",
    currentStageNumber: 2,
    hasSubmission: true,
  }),
  createChallenge({
    id: "mock-dashboard-umkm",
    title: "Dashboard Analitik Transaksi UMKM",
    targetRole: "Frontend Engineer (Entry Level)",
    description: "Tampilkan ringkasan omzet dan tren transaksi yang mudah dipahami pemilik usaha.",
    status: "BERJALAN",
    currentStageNumber: 2,
  }),
  createChallenge({
    id: "mock-cli-log",
    title: "CLI Parser Log Server Terdistribusi",
    targetRole: "Software Engineer (Entry Level)",
    description: "Buat CLI untuk mengolah log dari beberapa server dan merangkum kejadian penting.",
    status: "GUGUR",
    currentStageNumber: 2,
  }),
  createChallenge({
    id: "mock-monitoring",
    title: "Dashboard Monitoring Layanan",
    targetRole: "Frontend Engineer (Entry Level)",
    description: "Bangun tampilan untuk memantau ketersediaan dan waktu respons layanan.",
    status: "DITERIMA",
    currentStageNumber: 3,
  }),
  createChallenge({
    id: "mock-webhook-qris",
    title: "Integrasi Webhook Pembayaran QRIS",
    targetRole: "Fullstack Engineer (Entry Level)",
    description: "Tampilkan status pembayaran dari data webhook dan riwayat transaksi.",
    status: null,
  }),
];

function findChallenge(id: string) {
  const challenge = challenges.find((item) => item.id === id);
  if (!challenge) throw new Error("Tantangan mock tidak ditemukan.");
  return challenge;
}

// Keep mock mutations in this browser tab; they never hit real API routes.
export async function listMockChallenges(_path: string, { signal }: RequestInit): Promise<CandidateChallengeItem[]> {
  signal?.throwIfAborted();
  return challenges.map(({ id, title, targetRole, application }) => ({
    id, title, targetRole, applicationStatus: application?.status ?? null,
  }));
}

export async function getMockChallenge(path: string, { signal }: RequestInit): Promise<CandidateChallengeDetail> {
  signal?.throwIfAborted();
  return structuredClone(findChallenge(path.slice(path.lastIndexOf("/") + 1)));
}

export async function applyToMockChallenge(id: string) {
  const challenge = findChallenge(id);
  if (challenge.application) throw new Error("Kamu sudah melamar tantangan ini.");

  const firstStage = challenge.stages[0];
  challenge.application = {
    id: `lamaran-${id}`,
    status: "BERJALAN",
    currentStageNumber: firstStage.stageNumber,
    totalStages: challenge.stages.length,
  };
  firstStage.isLocked = false;
}

export async function submitMockWork(id: string, work: CandidateWork) {
  const { application, stages } = findChallenge(id);
  const stage = application && stages.find(({ stageNumber }) => stageNumber === application.currentStageNumber);
  if (!stage || !application || !canSubmitWork(application, stage)) {
    throw new Error("Tahap ini tidak menerima kiriman.");
  }

  stage.submission = { ...work, id: `kiriman-${stage.id}`, submittedAt: new Date().toISOString() };
  stage.progressStatus = "MENUNGGU_PENILAIAN";
}
