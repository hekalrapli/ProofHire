import type { ApplicationStatus, StageDecision, StageProgress } from "./candidate";

export interface CriterionInput {
  id?: string;
  name: string;
  weight: number;
  minScore: number;
}

export interface StageInput {
  id?: string;
  title: string;
  instructions: string;
  passingThreshold: number;
  criteria: CriterionInput[];
}

// Dipakai POST dan PATCH. Urutan array = urutan tahap. Saat mengubah tantangan,
// tahap/kriteria lama membawa id dan yang tidak ikut dikirim berarti dihapus.
export interface ChallengePayload {
  title: string;
  targetRole: string;
  description: string;
  stages: StageInput[];
}

export interface Criterion {
  id: string;
  name: string;
  weight: number;
  minScore: number;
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
  decision?: StageDecision;
  decisionReason?: string;
  scores: { criterionId: string; score: number }[];
}

export interface AiSummary {
  techStack: string[];
  claimedFeatures: string[];
  needsVerification: string[];
  generatedAt: string;
}

export type AiSummaryResult =
  | { status: "AVAILABLE"; summary: AiSummary }
  | { status: "UNAVAILABLE" };

export interface RecruiterSubmission {
  id: string;
  applicationId?: string;
  applicationStatus?: ApplicationStatus;
  candidate: { id: string; name: string; email: string };
  repositoryUrl: string;
  summary: string;
  submittedAt: string;
  assessment: RecruiterAssessment | null;
  aiSummary?: AiSummary | null;
}

interface StageInfo {
  id: string;
  stageNumber: number;
  title: string;
  instructions: string;
}

export interface RecruiterStage extends StageInfo {
  passingThreshold: number;
  rubricLockedAt: string | null;
  criteria: Criterion[];
  submissions: RecruiterSubmission[];
}

interface ChallengeInfo {
  id: string;
  title: string;
  targetRole: string;
  description: string;
}

export interface RecruiterChallengeDetail extends ChallengeInfo {
  stageOrderLocked?: boolean;
  stages: RecruiterStage[];
}

// API di dev masih mengirim bentuk satu tahap ini sampai endpoint multi-stage digabung.
export type RecruiterChallengeResponse = RecruiterChallengeDetail | (ChallengeInfo & {
  stage: StageInfo & { criteria: Omit<Criterion, "minScore">[] };
  submissions: RecruiterSubmission[];
});

interface ApplicationState {
  id: string;
  status: ApplicationStatus;
  currentStageId: string | null;
}

export interface AssessmentResult {
  assessment: RecruiterAssessment;
  application: ApplicationState | null;
}

export type AssessmentResponse = AssessmentResult | RecruiterAssessment;

export interface StageResult {
  id: string;
  stageNumber: number;
  title: string;
  passingThreshold: number;
  progressStatus: StageProgress;
  decision: StageDecision | null;
  finalScore: number | null;
  criteria: (Criterion & { score: number | null })[];
}

export interface AuditLog {
  id: string;
  actorType: "SYSTEM" | "RECRUITER";
  actor: { name: string } | null;
  actionType:
    | "SUBMISSION_CREATED"
    | "ASSESSMENT_SAVED"
    | "STAGE_ADVANCED"
    | "APPLICATION_REJECTED"
    | "APPLICATION_ACCEPTED"
    | "APPLICATION_REACTIVATED";
  stage: { title: string } | null;
  fromStage: { title: string } | null;
  toStage: { title: string } | null;
  fromStatus: string;
  toStatus: string;
  reason: string;
  createdAt: string;
}

export interface ApplicationSummary {
  application: ApplicationState;
  candidate: { id: string; name: string };
  challenge: { id: string; title: string; targetRole: string };
  stages: StageResult[];
  auditLogs: AuditLog[];
}
