import type {
  AssessmentResponse,
  AssessmentResult,
  RecruiterChallengeDetail,
  RecruiterChallengeResponse,
  RecruiterStage,
  RecruiterSubmission,
} from "@/types/recruiter";

export function normalizeRecruiterChallenge(
  challenge: RecruiterChallengeResponse,
): RecruiterChallengeDetail {
  if ("stages" in challenge) {
    return { ...challenge, stages: [...challenge.stages].sort((a, b) => a.stageNumber - b.stageNumber) };
  }

  const { stage, submissions, ...info } = challenge;
  return {
    ...info,
    stages: [{
      ...stage,
      passingThreshold: 70,
      rubricLockedAt: null,
      criteria: stage.criteria.map((criterion) => ({ ...criterion, minScore: 1 })),
      submissions,
    }],
  };
}

export function normalizeAssessmentResult(result: AssessmentResponse): AssessmentResult {
  return "assessment" in result ? result : { assessment: result, application: null };
}

export function formatStageLabel({ stageNumber, title }: { stageNumber: number; title: string }) {
  const position = `Tahap ${stageNumber}`;
  return title === position ? position : `${position} · ${title}`;
}

// Tahap dari Milestone 1 bisa sudah dinilai tanpa rubricLockedAt, jadi penilaiannya ikut dicek.
export function isRubricLocked({ rubricLockedAt, submissions }: RecruiterStage) {
  return Boolean(rubricLockedAt) || submissions.some(({ assessment }) => Boolean(assessment));
}

export function isStageOrderLocked({ stageOrderLocked, stages }: RecruiterChallengeDetail) {
  return stageOrderLocked ?? stages.some(({ submissions }) =>
    submissions.some(({ assessment }) => assessment?.decision === "LOLOS"),
  );
}

export function listStageSubmissions(stages: RecruiterStage[]) {
  return stages
    .flatMap((stage) => stage.submissions.map((submission) => ({ stage, submission })))
    .sort((a, b) => Date.parse(b.submission.submittedAt) - Date.parse(a.submission.submittedAt));
}

export function canAssess({ applicationStatus = "BERJALAN", assessment }: RecruiterSubmission) {
  return applicationStatus === "BERJALAN" && assessment?.decision !== "LOLOS";
}

export function needsReassessment({ applicationStatus, assessment }: RecruiterSubmission) {
  return applicationStatus === "BERJALAN" && assessment?.decision === "TIDAK_LOLOS";
}
