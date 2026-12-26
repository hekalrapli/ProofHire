-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('BERJALAN', 'GUGUR', 'DITERIMA');

-- CreateEnum
CREATE TYPE "StageDecision" AS ENUM ('LOLOS', 'TIDAK_LOLOS');

-- CreateEnum
CREATE TYPE "AuditActorType" AS ENUM ('SYSTEM', 'RECRUITER');

-- CreateEnum
CREATE TYPE "AuditActionType" AS ENUM ('SUBMISSION_CREATED', 'ASSESSMENT_SAVED', 'STAGE_ADVANCED', 'APPLICATION_REJECTED', 'APPLICATION_ACCEPTED', 'APPLICATION_REACTIVATED');

-- AlterTable
ALTER TABLE "applications" ADD COLUMN     "current_stage_id" UUID,
ADD COLUMN     "status" "ApplicationStatus" NOT NULL DEFAULT 'BERJALAN',
ADD COLUMN     "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "assessments" ADD COLUMN     "decision" "StageDecision" NOT NULL DEFAULT 'LOLOS',
ADD COLUMN     "decision_reason" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "criteria" ADD COLUMN     "min_score" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "stages" ADD COLUMN     "passing_threshold" DECIMAL(5,1) NOT NULL DEFAULT 70.0,
ADD COLUMN     "rubric_locked_at" TIMESTAMPTZ(6);

-- CreateTable
CREATE TABLE "application_audit_logs" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "actor_type" "AuditActorType" NOT NULL,
    "actor_id" UUID,
    "action_type" "AuditActionType" NOT NULL,
    "stage_id" UUID,
    "from_stage_id" UUID,
    "to_stage_id" UUID,
    "from_status" VARCHAR(60) NOT NULL,
    "to_status" VARCHAR(60) NOT NULL,
    "reason" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "application_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submission_ai_summaries" (
    "id" UUID NOT NULL,
    "submission_id" UUID NOT NULL,
    "tech_stack" JSONB NOT NULL,
    "claimed_features" JSONB NOT NULL,
    "needs_verification" JSONB NOT NULL,
    "model_name" VARCHAR(80) NOT NULL,
    "generated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "submission_ai_summaries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "application_audit_logs_application_id_created_at_idx" ON "application_audit_logs"("application_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "submission_ai_summaries_submission_id_key" ON "submission_ai_summaries"("submission_id");

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_current_stage_id_fkey" FOREIGN KEY ("current_stage_id") REFERENCES "stages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_audit_logs" ADD CONSTRAINT "application_audit_logs_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_audit_logs" ADD CONSTRAINT "application_audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_audit_logs" ADD CONSTRAINT "application_audit_logs_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "stages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_audit_logs" ADD CONSTRAINT "application_audit_logs_from_stage_id_fkey" FOREIGN KEY ("from_stage_id") REFERENCES "stages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_audit_logs" ADD CONSTRAINT "application_audit_logs_to_stage_id_fkey" FOREIGN KEY ("to_stage_id") REFERENCES "stages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_ai_summaries" ADD CONSTRAINT "submission_ai_summaries_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Constraints
ALTER TABLE "stages"
    ADD CONSTRAINT "stages_passing_threshold_check"
        CHECK ("passing_threshold" BETWEEN 0 AND 100);

ALTER TABLE "criteria"
    ADD CONSTRAINT "criteria_min_score_check"
        CHECK ("min_score" BETWEEN 1 AND 5);

-- Backfill existing applications
UPDATE "applications" AS a
SET "current_stage_id" = s."id"
    FROM "stages" AS s
WHERE a."challenge_id" = s."challenge_id"
  AND s."stage_number" = 1
  AND a."current_stage_id" IS NULL;