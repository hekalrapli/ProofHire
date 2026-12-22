import { describe, expect, it } from "vitest";
import type { CandidateApplication, CandidateChallengeResponse, CandidateStage } from "@/types/candidate";
import { canSubmitWork, normalizeCandidateChallenge } from "./candidate-progress";

const activeStage: CandidateStage = {
  id: "stage-2",
  stageNumber: 2,
  title: "Teknis",
  instructions: "Kirim repositori.",
  progressStatus: "BELUM_KIRIM",
  decision: null,
  isLocked: false,
  feedback: [],
};

const application: CandidateApplication = {
  id: "application-1",
  status: "BERJALAN",
  currentStageNumber: 2,
  totalStages: 3,
};

describe("canSubmitWork", () => {
  it("allows an unsubmitted, unlocked active stage", () => {
    expect(canSubmitWork(application, activeStage)).toBe(true);
  });

  it.each([
    { stageNumber: 1 },
    { stageNumber: 3 },
    { isLocked: true },
    { progressStatus: "MENUNGGU_PENILAIAN" },
    { progressStatus: "DINILAI", decision: "TIDAK_LOLOS" },
  ] satisfies Partial<CandidateStage>[])("blocks stage %o", (change) => {
    expect(canSubmitWork(application, { ...activeStage, ...change })).toBe(false);
  });

  it.each(["GUGUR", "DITERIMA"] as const)("blocks a %s application", (status) => {
    expect(canSubmitWork({ ...application, status }, activeStage)).toBe(false);
  });
});

describe("normalizeCandidateChallenge", () => {
  const legacyChallenge = {
    id: "challenge-1",
    title: "Tantangan M1",
    targetRole: "Frontend Engineer",
    description: "Deskripsi tantangan.",
    stage: {
      id: "stage-1",
      stageNumber: 1,
      title: "Penyaringan",
      instructions: "Kirim repositori.",
    },
    application: { id: "application-1" },
    submission: {
      id: "submission-1",
      repositoryUrl: "https://github.com/demo/portfolio",
      summary: "Ringkasan karya.",
      submittedAt: "2026-12-22T00:00:00Z",
    },
  } satisfies CandidateChallengeResponse;

  it("keeps an existing single-stage submission attached to its stage", () => {
    const detail = normalizeCandidateChallenge(legacyChallenge);

    expect(detail.application).toMatchObject({ currentStageNumber: 1, totalStages: 1 });
    expect(detail.stages).toMatchObject([{
      progressStatus: "MENUNGGU_PENILAIAN",
      submission: legacyChallenge.submission,
      feedback: [],
    }]);
  });

  it("keeps a challenge without an application ready for the apply flow", () => {
    const detail = normalizeCandidateChallenge({ ...legacyChallenge, application: null, submission: null });

    expect(detail.application).toBeNull();
    expect(detail.stages).toMatchObject([{ progressStatus: "BELUM_KIRIM", isLocked: true }]);
  });

  it("uses the multi-stage response as provided, including an actual M2 single-stage challenge", () => {
    const detail = {
      id: legacyChallenge.id,
      title: legacyChallenge.title,
      targetRole: legacyChallenge.targetRole,
      description: legacyChallenge.description,
      application: { ...application, status: "DITERIMA", currentStageNumber: 1, totalStages: 1 },
      stages: [{ ...activeStage, stageNumber: 1, progressStatus: "DINILAI", decision: "LOLOS" }],
    } satisfies CandidateChallengeResponse;

    expect(normalizeCandidateChallenge(detail)).toBe(detail);
  });
});
