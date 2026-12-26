import { calculateWeightedScore } from "@/lib/scoring";
import type { ApplicationStatus } from "@/types/candidate";
import type {
  AiSummary,
  AiSummaryResult,
  ApplicationSummary,
  AssessmentResult,
  AuditLog,
  ChallengePayload,
  RecruiterAssessment,
  RecruiterChallengeDetail,
  RecruiterChallengeItem,
  RecruiterStage,
  RecruiterSubmission,
  StageInput,
} from "@/types/recruiter";

type MockStage = Omit<RecruiterStage, "submissions">;

interface MockWork {
  repositoryUrl: string;
  summary: string;
  // Tanpa isi ini, pembuatan AI summary selalu gagal supaya state fallback bisa dicoba.
  aiDraft?: Omit<AiSummary, "generatedAt">;
}

interface MockSubmission extends MockWork {
  id: string;
  stageId: string;
  submittedAt: string;
  assessment: RecruiterAssessment | null;
  aiSummary: AiSummary | null;
}

interface MockChallenge {
  id: string;
  title: string;
  targetRole: string;
  description: string;
  createdAt: string;
  stages: MockStage[];
}

interface MockApplication {
  id: string;
  challengeId: string;
  candidate: RecruiterSubmission["candidate"];
  status: ApplicationStatus;
  currentStageId: string;
  submissions: MockSubmission[];
  auditLogs: AuditLog[];
}

const recruiter = { name: "Nadia Kusuma" };
const challenges: MockChallenge[] = [];
const applications: MockApplication[] = [];
let lastId = 0;

function createId(prefix: string) {
  lastId += 1;
  return `${prefix}-${lastId}`;
}

function find<T extends { id: string }>(items: T[], id: string) {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new Error("Data mock tidak ditemukan.");
  return item;
}

function toStages(stages: StageInput[], previous: MockStage[] = []): MockStage[] {
  return stages.map(({ id = createId("tahap"), criteria, ...stage }, index) => ({
    ...stage,
    id,
    stageNumber: index + 1,
    rubricLockedAt: previous.find((item) => item.id === id)?.rubricLockedAt ?? null,
    criteria: criteria.map(({ id: criterionId = createId("kriteria"), ...criterion }) => ({
      ...criterion,
      id: criterionId,
    })),
  }));
}

function addChallenge({ stages, ...info }: ChallengePayload, createdAt: string) {
  const challenge = { ...info, id: createId("tantangan"), createdAt, stages: toStages(stages) };
  challenges.unshift(challenge);
  return challenge;
}

function addApplication({ id: challengeId, stages }: MockChallenge, name: string) {
  const id = createId("lamaran");
  const application: MockApplication = {
    id,
    challengeId,
    candidate: { id: `kandidat-${id}`, name, email: `${name.split(" ")[0].toLowerCase()}@example.com` },
    status: "BERJALAN",
    currentStageId: stages[0].id,
    submissions: [],
    auditLogs: [],
  };
  applications.push(application);
  return application;
}

function addAuditLog(
  application: MockApplication,
  log: Omit<AuditLog, "id" | "actorType" | "actor" | "fromStage" | "toStage"> & Partial<AuditLog>,
) {
  application.auditLogs.unshift({
    id: createId("log"),
    actorType: "SYSTEM",
    actor: null,
    fromStage: null,
    toStage: null,
    ...log,
  });
}

function submitWork(application: MockApplication, work: MockWork, submittedAt: string) {
  const stage = find(find(challenges, application.challengeId).stages, application.currentStageId);
  const submission: MockSubmission = {
    ...work,
    id: createId("kiriman"),
    stageId: stage.id,
    submittedAt,
    assessment: null,
    aiSummary: null,
  };
  application.submissions.push(submission);
  addAuditLog(application, {
    actionType: "SUBMISSION_CREATED",
    stage,
    fromStatus: "Belum kirim karya",
    toStatus: "Menunggu penilaian",
    reason: "Karya dikirim.",
    createdAt: submittedAt,
  });
  return submission;
}

function assess(
  application: MockApplication,
  submission: MockSubmission,
  scores: RecruiterAssessment["scores"],
  assessedAt: string,
): AssessmentResult {
  const { stages } = find(challenges, application.challengeId);
  const stage = find(stages, submission.stageId);
  if (application.status !== "BERJALAN" || application.currentStageId !== stage.id) {
    throw new Error("Lamaran tidak aktif pada tahap ini.");
  }

  const scored = stage.criteria.map((criterion) => ({
    ...criterion,
    score: scores.find(({ criterionId }) => criterionId === criterion.id)?.score ?? 0,
  }));
  const finalScore = calculateWeightedScore(scored);
  const unmet = [
    ...(finalScore < stage.passingThreshold ? ["threshold"] : []),
    ...(scored.some(({ score, minScore }) => score < minScore) ? ["min. score"] : []),
  ];
  const decision = unmet.length > 0 ? "TIDAK_LOLOS" : "LOLOS";
  const decisionReason = unmet.length > 0
    ? `Di bawah ${unmet.join(" dan ")}.`
    : "Memenuhi threshold dan min. score.";
  const assessment = { id: createId("penilaian"), finalScore, decision, decisionReason, scores } as const;

  submission.assessment = assessment;
  stage.rubricLockedAt ??= assessedAt;
  addAuditLog(application, {
    actorType: "RECRUITER",
    actor: recruiter,
    actionType: "ASSESSMENT_SAVED",
    stage,
    fromStatus: "Menunggu penilaian",
    toStatus: "Dinilai",
    reason: "Penilaian disimpan.",
    createdAt: assessedAt,
  });

  const event = { stage, fromStatus: "Berjalan", reason: decisionReason, createdAt: assessedAt };
  const nextStage = stages[stage.stageNumber];
  if (decision === "TIDAK_LOLOS") {
    application.status = "GUGUR";
    addAuditLog(application, { ...event, actionType: "APPLICATION_REJECTED", toStatus: "Gugur" });
  } else if (nextStage) {
    application.currentStageId = nextStage.id;
    addAuditLog(application, {
      ...event,
      actionType: "STAGE_ADVANCED",
      fromStage: stage,
      toStage: nextStage,
      toStatus: "Berjalan",
    });
  } else {
    application.status = "DITERIMA";
    addAuditLog(application, { ...event, actionType: "APPLICATION_ACCEPTED", toStatus: "Diterima" });
  }

  const { id, status, currentStageId } = application;
  return { assessment, application: { id, status, currentStageId } };
}

function reactivate(application: MockApplication, reason: string) {
  if (application.status !== "GUGUR") throw new Error("Lamaran ini tidak berstatus gugur.");

  const stage = find(find(challenges, application.challengeId).stages, application.currentStageId);
  application.status = "BERJALAN";
  addAuditLog(application, {
    actorType: "RECRUITER",
    actor: recruiter,
    actionType: "APPLICATION_REACTIVATED",
    stage,
    fromStatus: "Gugur",
    toStatus: "Berjalan",
    reason,
    createdAt: new Date().toISOString(),
  });
}

function generateAiSummary(submission: MockSubmission): AiSummaryResult {
  if (!submission.aiDraft) return { status: "UNAVAILABLE" };

  submission.aiSummary = { ...submission.aiDraft, generatedAt: new Date().toISOString() };
  return { status: "AVAILABLE", summary: submission.aiSummary };
}

function listChallenges(): RecruiterChallengeItem[] {
  return challenges.map(({ id, title, targetRole, createdAt }) => ({
    id,
    title,
    targetRole,
    createdAt,
    submissionCount: applications
      .filter(({ challengeId }) => challengeId === id)
      .reduce((total, { submissions }) => total + submissions.length, 0),
  }));
}

function getChallengeDetail(challenge: MockChallenge): RecruiterChallengeDetail {
  const applicants = applications.filter(({ challengeId }) => challengeId === challenge.id);

  return {
    ...challenge,
    stages: challenge.stages.map((stage) => ({
      ...stage,
      submissions: applicants.flatMap(({ id, status, candidate, submissions }) => submissions
        .filter(({ stageId }) => stageId === stage.id)
        .map((submission) => ({
          id: submission.id,
          applicationId: id,
          applicationStatus: status,
          candidate,
          repositoryUrl: submission.repositoryUrl,
          summary: submission.summary,
          submittedAt: submission.submittedAt,
          assessment: submission.assessment,
          aiSummary: submission.aiSummary,
        }))),
    })),
  };
}

function getApplicationSummary(application: MockApplication): ApplicationSummary {
  const { id, status, currentStageId, candidate, submissions, auditLogs } = application;
  const { stages, ...challenge } = find(challenges, application.challengeId);

  return {
    application: { id, status, currentStageId },
    candidate,
    challenge,
    stages: stages.map((stage) => {
      const submission = submissions.find(({ stageId }) => stageId === stage.id);
      const assessment = submission?.assessment;

      return {
        ...stage,
        progressStatus: assessment ? "DINILAI" : submission ? "MENUNGGU_PENILAIAN" : "BELUM_KIRIM",
        decision: assessment?.decision ?? null,
        finalScore: assessment?.finalScore ?? null,
        criteria: stage.criteria.map((criterion) => ({
          ...criterion,
          score: assessment?.scores.find(({ criterionId }) => criterionId === criterion.id)?.score ?? null,
        })),
      };
    }),
    auditLogs,
  };
}

function findSubmission(id: string) {
  const application = applications.find(({ submissions }) => submissions.some((item) => item.id === id));
  if (!application) throw new Error("Karya mock tidak ditemukan.");
  return { application, submission: find(application.submissions, id) };
}

function route(method: string, resource: string, id: string, action: string, body: unknown): unknown {
  switch (`${method} ${resource}/${action}`) {
    case "GET challenges/":
      return id ? getChallengeDetail(find(challenges, id)) : listChallenges();
    case "POST challenges/":
      return getChallengeDetail(addChallenge(body as ChallengePayload, new Date().toISOString()));
    case "PATCH challenges/": {
      const { stages, ...info } = body as ChallengePayload;
      const challenge = find(challenges, id);
      Object.assign(challenge, info, { stages: toStages(stages, challenge.stages) });
      return getChallengeDetail(challenge);
    }
    case "POST submissions/assessment": {
      const { application, submission } = findSubmission(id);
      const { scores } = body as { scores: RecruiterAssessment["scores"] };
      return assess(application, submission, scores, new Date().toISOString());
    }
    case "POST submissions/ai-summary":
      return generateAiSummary(findSubmission(id).submission);
    case "GET applications/summary":
      return getApplicationSummary(find(applications, id));
    case "POST applications/reactivate": {
      const application = find(applications, id);
      reactivate(application, (body as { reason: string }).reason);
      return {
        application: getApplicationSummary(application).application,
        auditLog: application.auditLogs[0],
      };
    }
    default:
      throw new Error("Rute mock tidak tersedia.");
  }
}

// Perubahan hanya tersimpan di tab ini dan kembali ke awal saat halaman dimuat ulang.
export async function handleMockRequest(path: string, init?: RequestInit) {
  const [resource, id = "", action = ""] = path.replace("/api/", "").split("/").map(decodeURIComponent);
  const body = init?.body ? JSON.parse(String(init.body)) : undefined;

  await new Promise((resolve) => setTimeout(resolve, action === "ai-summary" ? 1500 : 300));
  return structuredClone(route(init?.method ?? "GET", resource, id, action, body));
}

const rubric = [
  { name: "Fungsionalitas & Spesifikasi", weight: 35, minScore: 3 },
  { name: "Kualitas & Struktur Kode", weight: 25, minScore: 3 },
  { name: "Desain Skema Data & API", weight: 20, minScore: 3 },
  { name: "Pengujian & Dokumentasi", weight: 20, minScore: 2 },
];

function createStage(title: string, instructions: string, passingThreshold = 70): StageInput {
  return { title, instructions, passingThreshold, criteria: rubric };
}

function assessLatest(application: MockApplication, values: number[], assessedAt: string) {
  const submission = application.submissions[application.submissions.length - 1];
  const { criteria } = find(find(challenges, application.challengeId).stages, submission.stageId);
  const scores = criteria.map(({ id }, index) => ({ criterionId: id, score: values[index] }));
  assess(application, submission, scores, assessedAt);
}

addChallenge({
  title: "Integrasi Webhook Pembayaran QRIS",
  targetRole: "Fullstack Engineer (Entry Level)",
  description: "Tampilkan status pembayaran dari data webhook dan riwayat transaksi.",
  stages: [
    createStage("Penyaringan", "Jelaskan alur webhook dan cara menangani notifikasi ganda."),
    createStage("Teknis", "Bangun endpoint webhook beserta halaman riwayat transaksi.", 75),
  ],
}, "2026-12-18T02:00:00.000Z");

const dashboard = addChallenge({
  title: "Dashboard Analitik Transaksi UMKM",
  targetRole: "Frontend Engineer (Entry Level)",
  description: "Tampilkan ringkasan omzet dan tren transaksi yang mudah dipahami pemilik usaha.",
  stages: [
    createStage("Penyaringan", "Kirim rancangan halaman dan alasan pemilihan grafiknya."),
    createStage("Teknis", "Bangun dashboard yang responsif dari data contoh."),
  ],
}, "2026-12-19T02:00:00.000Z");

const clinic = addChallenge({
  title: "REST API Layanan Antrean Klinik",
  targetRole: "Backend Engineer (Entry Level)",
  description: "Klinik mitra melayani 400+ pasien per hari. Bangun layanan untuk mengelola antrean pasien secara terstruktur.",
  stages: [
    createStage("Penyaringan", "Sediakan endpoint REST API untuk daftar antrean."),
    createStage("Teknis", "Lengkapi layanan dengan transaksi antrean, validasi, dan pengujian."),
    createStage("Final", "Dokumentasikan keputusan teknis dan demonstrasikan fitur utama.", 75),
  ],
}, "2026-12-20T02:00:00.000Z");

const bayu = addApplication(dashboard, "Bayu Nugroho");
submitWork(bayu, {
  repositoryUrl: "https://github.com/example/umkm-insight",
  summary: "Rancangan dashboard dengan tiga grafik utama. Repositori masih privat.",
}, "2026-12-21T03:20:00.000Z");
assessLatest(bayu, [3, 3, 2, 2], "2026-12-21T08:05:00.000Z");

const intan = addApplication(dashboard, "Intan Permata");
submitWork(intan, {
  repositoryUrl: "https://github.com/example/warung-dashboard",
  summary: "Dashboard React dan TypeScript. Grafik omzet harian bisa dilihat per bulan.",
  aiDraft: {
    techStack: ["React", "TypeScript", "Recharts"],
    claimedFeatures: ["Grafik omzet harian", "Rangkuman transaksi per bulan"],
    needsVerification: ["Tampilan di layar ponsel", "Sumber data contoh"],
  },
}, "2026-12-22T04:45:00.000Z");

const siti = addApplication(clinic, "Siti Rahmawati");
const sitiWork = {
  repositoryUrl: "https://github.com/example/klinik-antrean",
  summary: "Layanan antrean Node.js dan PostgreSQL dengan 24 pengujian otomatis.",
  aiDraft: {
    techStack: ["Node.js", "Express", "PostgreSQL"],
    claimedFeatures: ["Nomor antrean per poli", "Riwayat panggilan pasien"],
    needsVerification: ["24 pengujian otomatis lulus"],
  },
};
submitWork(siti, sitiWork, "2026-12-20T05:00:00.000Z");
assessLatest(siti, [5, 5, 4, 4], "2026-12-20T07:30:00.000Z");
submitWork(siti, sitiWork, "2026-12-21T02:10:00.000Z");
assessLatest(siti, [5, 4, 4, 4], "2026-12-21T06:40:00.000Z");
const sitiFinal = submitWork(siti, sitiWork, "2026-12-22T01:15:00.000Z");
sitiFinal.aiSummary = { ...sitiWork.aiDraft, generatedAt: "2026-12-22T03:14:00.000Z" };
assessLatest(siti, [5, 4, 5, 4], "2026-12-22T05:00:00.000Z");

const dimas = addApplication(clinic, "Dimas Saputra");
const dimasWork = {
  repositoryUrl: "https://github.com/example/antrean-service",
  summary: "REST API Laravel dan MySQL untuk mendaftarkan serta memanggil pasien.",
};
submitWork(dimas, dimasWork, "2026-12-20T09:00:00.000Z");
assessLatest(dimas, [5, 5, 3, 3], "2026-12-21T02:00:00.000Z");
submitWork(dimas, dimasWork, "2026-12-22T06:10:00.000Z");
assessLatest(dimas, [4, 3, 2, 3], "2026-12-22T07:21:00.000Z");

const raka = addApplication(clinic, "Raka Pratama");
const rakaWork = {
  repositoryUrl: "https://github.com/example/medika-queue-api",
  summary: "Dibangun dengan Go (Fiber) dan PostgreSQL. Memuat endpoint antrean, panggil pasien, dan cek status, dengan 8 unit test.",
  aiDraft: {
    techStack: ["Go", "Fiber", "PostgreSQL"],
    claimedFeatures: ["Endpoint antrean, panggil pasien, dan cek status", "Validasi input dan transaksi antrean"],
    needsVerification: ["8 unit test lulus", "Keamanan transaksi antrean"],
  },
};
submitWork(raka, rakaWork, "2026-12-20T10:00:00.000Z");
assessLatest(raka, [5, 4, 4, 4], "2026-12-21T03:00:00.000Z");
submitWork(raka, rakaWork, "2026-12-22T08:00:00.000Z");
