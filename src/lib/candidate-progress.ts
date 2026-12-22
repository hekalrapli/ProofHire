import type {
  CandidateApplication,
  CandidateChallengeDetail,
  CandidateChallengeResponse,
  CandidateStage,
} from "@/types/candidate";

export function normalizeCandidateChallenge(
  challenge: CandidateChallengeResponse,
): CandidateChallengeDetail {
  if ("stages" in challenge) return challenge;

  const { application, stage, submission, ...info } = challenge;
  return {
    ...info,
    application: application && {
      id: application.id,
      status: "BERJALAN",
      currentStageNumber: stage.stageNumber,
      totalStages: 1,
    },
    stages: [{
      ...stage,
      progressStatus: submission ? "MENUNGGU_PENILAIAN" : "BELUM_KIRIM",
      decision: null,
      isLocked: !application,
      submission,
      feedback: [],
    }],
  };
}

export function canSubmitWork(application: CandidateApplication, stage: CandidateStage) {
  return (
    application.status === "BERJALAN" &&
    application.currentStageNumber === stage.stageNumber &&
    !stage.isLocked &&
    stage.progressStatus === "BELUM_KIRIM" &&
    !stage.submission &&
    !stage.decision
  );
}
