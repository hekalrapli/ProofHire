import { Prisma } from "@prisma/client";
import { evaluateStage } from "@/lib/scoring";
import { resolveStageTransition } from "@/lib/stage-progression";
import {
    findNextStage,
    findSubmissionForAssessment,
    saveAssessment,
    withAssessmentTransaction,
} from "@/repositories/assessments";
import type { AssessSubmissionInput } from "@/validators/assessments";

function reject(status: number, code: string, message: string) {
    return { status, error: { code, message } };
}

export async function assessSubmission(
    submissionId: string,
    recruiterId: string,
    input: AssessSubmissionInput,
) {
    try {
        return await withAssessmentTransaction(async (tx) => {
            const submission = await findSubmissionForAssessment(tx, submissionId);
            if (!submission) {
                return reject(404, "SUBMISSION_NOT_FOUND", "Karya tidak ditemukan.");
            }

            const { application, stage, stageId } = submission;
            if (application.challenge.recruiterId !== recruiterId) {
                return reject(403, "FORBIDDEN", "Tantangan ini bukan milik Anda.");
            }

            if (application.status !== "BERJALAN") {
                return reject(409, "APPLICATION_NOT_ACTIVE", "Lamaran sudah tidak berjalan.");
            }

            if (application.currentStageId !== stageId ||
                application.challengeId !== stage.challengeId) {
                return reject(409, "APPLICATION_NOT_ACTIVE", "Karya bukan dari tahap aktif.");
            }

            const scoresById = new Map(
                input.scores.map(({ criterionId, score }) => [criterionId, score]),
            );
            if (scoresById.size !== input.scores.length ||
                scoresById.size !== stage.criteria.length) {
                return reject(400, "VALIDATION_ERROR", "Isi tepat satu nilai untuk setiap kriteria.");
            }

            const scores = [];
            for (const { id, name, weight, minScore } of stage.criteria) {
                const score = scoresById.get(id);
                if (score === undefined) {
                    return reject(400, "VALIDATION_ERROR", "Kriteria tidak sesuai dengan rubrik.");
                }
                scores.push({ criterionId: id, criterionName: name, weight, minScore, score });
            }

            const passingThreshold = Number(stage.passingThreshold);
            const evaluation = evaluateStage(scores, passingThreshold);
            const nextStage = evaluation.decision === "LOLOS"
                ? await findNextStage(tx, stage.challengeId, stage.stageNumber)
                : null;
            const transition = resolveStageTransition(
                evaluation.decision, stageId, nextStage?.id ?? null,
            );

            const saved = await saveAssessment(tx, {
                submissionId,
                recruiterId,
                applicationId: application.id,
                stageId,
                hasAssessment: submission.assessment !== null,
                ...evaluation,
                scores,
                transition,
            });

            return {
                status: 200,
                data: {
                    assessment: { ...saved.assessment, ...evaluation, passingThreshold, scores },
                    application: saved.application,
                },
            };
        });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
            return reject(409, "ASSESSMENT_CONFLICT", "Data berubah saat dinilai. Muat ulang lalu coba lagi.");
        }
        throw error;
    }
}