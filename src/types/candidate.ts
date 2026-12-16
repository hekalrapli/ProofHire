export type ApplicationStatus = "NOT_APPLIED" | "APPLIED" | "SUBMITTED";

export interface CandidateChallengeItem {
  id: string;
  title: string;
  targetRole: string;
  applicationStatus: ApplicationStatus;
  createdAt: string;
}

export interface CandidateWork {
  repositoryUrl: string;
  summary: string;
}

export interface CandidateChallengeProgress {
  application: {
    id: string;
    createdAt: string;
  } | null;
  submission: (CandidateWork & {
    id: string;
    submittedAt: string;
  }) | null;
}

export interface CandidateChallengeDetail extends CandidateChallengeProgress {
  id: string;
  title: string;
  targetRole: string;
  description: string;
  stage: {
    id: string;
    stageNumber: number;
    title: string;
    instructions: string;
  };
}
