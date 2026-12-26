import { describe, expect, it } from "vitest";
import {
  canAssess,
  formatStageLabel,
  isRubricLocked,
  isStageOrderLocked,
  listStageSubmissions,
  needsReassessment,
  normalizeAssessmentResult,
  normalizeRecruiterChallenge,
} from "@/lib/recruiter-challenge";
import type {
  RecruiterAssessment,
  RecruiterChallengeDetail,
  RecruiterStage,
  RecruiterSubmission,
} from "@/types/recruiter";

const info = {
  id: "tantangan-1",
  title: "REST API Antrean",
  targetRole: "Backend Engineer",
  description: "Bangun API.",
};

function makeSubmission(id: string, change: Partial<RecruiterSubmission> = {}): RecruiterSubmission {
  return {
    id,
    candidate: { id: "kandidat-1", name: "Raka", email: "raka@example.com" },
    repositoryUrl: "https://github.com/example/antrean",
    summary: "Versi pertama.",
    submittedAt: "2026-12-22T00:00:00Z",
    assessment: null,
    ...change,
  };
}

function makeAssessment(decision?: RecruiterAssessment["decision"]): RecruiterAssessment {
  return { id: "penilaian-1", finalScore: 72, decision, scores: [] };
}

function makeStage(stageNumber: number, change: Partial<RecruiterStage> = {}): RecruiterStage {
  return {
    id: `tahap-${stageNumber}`,
    stageNumber,
    title: "Teknis",
    instructions: "Kirim repositori.",
    passingThreshold: 70,
    rubricLockedAt: null,
    criteria: [],
    submissions: [],
    ...change,
  };
}

describe("normalizeRecruiterChallenge", () => {
  it("mengubah respons satu tahap Milestone 1 menjadi daftar tahap", () => {
    const submissions = [makeSubmission("kiriman-1")];
    const result = normalizeRecruiterChallenge({
      ...info,
      stage: {
        id: "tahap-1",
        stageNumber: 1,
        title: "Tahap 1",
        instructions: "Kirim repositori.",
        criteria: [{ id: "kriteria-1", name: "Fungsionalitas", weight: 100 }],
      },
      submissions,
    });

    expect(result).toEqual({
      ...info,
      stages: [makeStage(1, {
        title: "Tahap 1",
        criteria: [{ id: "kriteria-1", name: "Fungsionalitas", weight: 100, minScore: 1 }],
        submissions,
      })],
    });
  });

  it("mengurutkan tahap Milestone 2 berdasarkan nomornya", () => {
    const { stages } = normalizeRecruiterChallenge({ ...info, stages: [makeStage(3), makeStage(1), makeStage(2)] });
    expect(stages.map(({ stageNumber }) => stageNumber)).toEqual([1, 2, 3]);
  });
});

describe("normalizeAssessmentResult", () => {
  it("menerima respons penilaian Milestone 1 dan Milestone 2", () => {
    const assessment = makeAssessment("LOLOS");
    const application = { id: "lamaran-1", status: "BERJALAN", currentStageId: "tahap-2" } as const;

    expect(normalizeAssessmentResult(assessment)).toEqual({ assessment, application: null });
    expect(normalizeAssessmentResult({ assessment, application })).toEqual({ assessment, application });
  });
});

describe("kondisi terkunci", () => {
  it("mengunci rubrik dari rubricLockedAt atau penilaian yang sudah ada", () => {
    expect(isRubricLocked(makeStage(1))).toBe(false);
    expect(isRubricLocked(makeStage(1, { submissions: [makeSubmission("kiriman-1")] }))).toBe(false);
    expect(isRubricLocked(makeStage(1, { rubricLockedAt: "2026-12-22T00:00:00Z" }))).toBe(true);
    expect(isRubricLocked(makeStage(1, {
      submissions: [makeSubmission("kiriman-1", { assessment: makeAssessment() })],
    }))).toBe(true);
  });

  it("mengunci urutan hanya setelah ada kandidat yang lolos tahap", () => {
    const withDecision = (decision: "LOLOS" | "TIDAK_LOLOS"): RecruiterChallengeDetail => ({
      ...info,
      stages: [
        makeStage(1, { submissions: [makeSubmission("kiriman-1", { assessment: makeAssessment(decision) })] }),
        makeStage(2),
      ],
    });

    expect(isStageOrderLocked(withDecision("TIDAK_LOLOS"))).toBe(false);
    expect(isStageOrderLocked(withDecision("LOLOS"))).toBe(true);
  });

  it("mendahulukan status urutan dari API", () => {
    expect(isStageOrderLocked({ ...info, stages: [makeStage(1)], stageOrderLocked: true })).toBe(true);
  });
});

describe("daftar karya", () => {
  it("menggabungkan karya semua tahap dari yang terbaru", () => {
    const items = listStageSubmissions([
      makeStage(1, { submissions: [makeSubmission("lama", { submittedAt: "2026-12-20T00:00:00Z" })] }),
      makeStage(2, { submissions: [makeSubmission("baru", { submittedAt: "2026-12-22T00:00:00Z" })] }),
    ]);

    expect(items.map(({ stage, submission }) => [submission.id, stage.stageNumber])).toEqual([["baru", 2], ["lama", 1]]);
  });

  it("menulis label tahap tanpa mengulang nama bawaan Milestone 1", () => {
    expect(formatStageLabel({ stageNumber: 2, title: "Teknis" })).toBe("Tahap 2 · Teknis");
    expect(formatStageLabel({ stageNumber: 1, title: "Tahap 1" })).toBe("Tahap 1");
  });

  it.each([
    { status: undefined, decision: undefined, assessable: true, reassess: false },
    { status: "BERJALAN", decision: undefined, assessable: true, reassess: false },
    { status: "BERJALAN", decision: "TIDAK_LOLOS", assessable: true, reassess: true },
    { status: "BERJALAN", decision: "LOLOS", assessable: false, reassess: false },
    { status: "GUGUR", decision: "TIDAK_LOLOS", assessable: false, reassess: false },
    { status: "DITERIMA", decision: "LOLOS", assessable: false, reassess: false },
  ] as const)("menentukan karya yang bisa dinilai: $status, $decision", ({ status, decision, assessable, reassess }) => {
    const submission = makeSubmission("kiriman-1", {
      applicationStatus: status,
      assessment: decision ? makeAssessment(decision) : null,
    });

    expect(canAssess(submission)).toBe(assessable);
    expect(needsReassessment(submission)).toBe(reassess);
  });
});
