export type ApplicationStatus = "BERJALAN" | "GUGUR" | "DITERIMA";
export type StageProgress = "BELUM_KIRIM" | "MENUNGGU_PENILAIAN" | "DINILAI";
export type StageDecision = "LOLOS" | "TIDAK_LOLOS";

export interface CandidateChallengeItem {
  id: string;
  title: string;
  targetRole: string;
  applicationStatus: ApplicationStatus | "NOT_APPLIED" | "APPLIED" | "SUBMITTED" | null;
}

export interface CandidateWork {
  repositoryUrl: string;
  summary: string;
}

interface CandidateSubmission extends CandidateWork {
  id: string;
  submittedAt: string;
}

export interface CandidateApplication {
  id: string;
  status: ApplicationStatus;
  currentStageNumber: number;
  totalStages: number;
}

interface CandidateStageInfo {
  id: string;
  stageNumber: number;
  title: string;
  instructions: string;
}

export interface CandidateStage extends CandidateStageInfo {
  progressStatus: StageProgress;
  decision: StageDecision | null;
  isLocked: boolean;
  submission?: CandidateSubmission | null;
  feedback: {
    dimension: string;
    rating: "Sangat baik" | "Baik" | "Cukup" | "Kurang";
  }[];
}

interface ChallengeInfo {
  id: string;
  title: string;
  targetRole: string;
  description: string;
}

export interface CandidateChallengeDetail extends ChallengeInfo {
  application: CandidateApplication | null;
  stages: CandidateStage[];
}

// The dev API still returns this shape until the multi-stage endpoints land.
export type CandidateChallengeResponse = CandidateChallengeDetail | (ChallengeInfo & {
  application: { id: string } | null;
  stage: CandidateStageInfo;
  submission: CandidateSubmission | null;
});
