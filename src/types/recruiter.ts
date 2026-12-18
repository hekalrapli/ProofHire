export interface CriterionInput {
  name: string;
  weight: number;
}

export interface CreateChallengePayload {
  title: string;
  targetRole: string;
  description: string;
  instructions: string;
  criteria: CriterionInput[];
}

export interface Criterion extends CriterionInput {
  id: string;
  orderIndex: number;
}

export interface CreatedChallenge {
  id: string;
  title: string;
  targetRole: string;
  description: string;
  stage: {
    id: string;
    stageNumber: number;
    title: string;
    instructions: string;
    criteria: Criterion[];
  };
  createdAt: string;
}

export interface RecruiterChallengeItem {
  id: string;
  title: string;
  targetRole: string;
  submissionCount: number;
  createdAt: string;
}

export interface RecruiterAssessment {
  id: string;
  finalScore: number;
  assessedAt: string;
  scores: { criterionId: string; score: number }[];
}

export interface RecruiterSubmission {
  id: string;
  candidate: { id: string; name: string; email: string };
  repositoryUrl: string;
  summary: string;
  submittedAt: string;
  assessment: RecruiterAssessment | null;
}

export interface RecruiterChallengeDetail extends Omit<CreatedChallenge, "createdAt"> {
  submissions: RecruiterSubmission[];
}
