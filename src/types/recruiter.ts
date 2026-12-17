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
