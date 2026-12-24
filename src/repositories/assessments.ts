import { Prisma, type StageDecision } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { resolveStageTransition } from "@/lib/stage-progression";
import type { AssessSubmissionInput } from "@/validators/assessments";

export function withAssessmentTransaction<T>(
    run: (tx: Prisma.TransactionClient) => Promise<T>,
) {
    return prisma.$transaction(run, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
}

export function findSubmissionForAssessment(tx: Prisma.TransactionClient, id: string) {
    return tx.submission.findUnique({
        where: { id },
        select: {
            stageId: true,
            assessment: { select: { id: true } },
            application: {
                select: {
                    id: true,
                    challengeId: true,
                    status: true,
                    currentStageId: true,
                    challenge: { select: { recruiterId: true } },
                },
            },
            stage: {
                select: {
                    challengeId: true,
                    stageNumber: true,
                    passingThreshold: true,
                    criteria: {
                        orderBy: { orderIndex: "asc" },
                        select: { id: true, name: true, weight: true, minScore: true },
                    },
                },
            },
        },
    });
}

export function findNextStage(
    tx: Prisma.TransactionClient,
    challengeId: string,
    stageNumber: number,
) {
    return tx.stage.findFirst({
        where: { challengeId, stageNumber: { gt: stageNumber } },
        orderBy: { stageNumber: "asc" },
        select: { id: true },
    });
}

type SaveAssessmentInput = {
    submissionId: string;
    recruiterId: string;
    applicationId: string;
    stageId: string;
    hasAssessment: boolean;
    finalScore: number;
    decision: StageDecision;
    decisionReason: string;
    scores: AssessSubmissionInput["scores"];
    transition: ReturnType<typeof resolveStageTransition>;
};

export async function saveAssessment(
    tx: Prisma.TransactionClient,
    input: SaveAssessmentInput,
) {
    const {
        submissionId, recruiterId, applicationId, stageId, hasAssessment,
        finalScore, decision, decisionReason, scores, transition,
    } = input;
    const assessedAt = new Date();

    await tx.stage.updateMany({
        where: { id: stageId, rubricLockedAt: null },
        data: { rubricLockedAt: assessedAt },
    });

    const values = { recruiterId, finalScore, decision, decisionReason, assessedAt };
    const assessment = await tx.assessment.upsert({
        where: { submissionId },
        create: { submissionId, ...values },
        update: values,
        select: { id: true, submissionId: true, recruiterId: true, assessedAt: true },
    });

    for (const { criterionId, score } of scores) {
        const key = { assessmentId: assessment.id, criterionId };
        await tx.assessmentScore.upsert({
            where: { assessmentId_criterionId: key },
            create: { ...key, score },
            update: { score },
        });
    }

    const application = await tx.application.update({
        where: { id: applicationId },
        data: { status: transition.status, currentStageId: transition.currentStageId },
        select: { id: true, status: true, currentStageId: true },
    });

    const advanced = transition.actionType === "STAGE_ADVANCED";
    await tx.applicationAuditLog.createMany({
        data: [
            {
                applicationId,
                stageId,
                actorType: "RECRUITER",
                actorId: recruiterId,
                actionType: "ASSESSMENT_SAVED",
                fromStatus: hasAssessment ? "DINILAI" : "MENUNGGU_PENILAIAN",
                toStatus: "DINILAI",
                reason: hasAssessment ? "Penilaian diperbarui." : "Penilaian disimpan.",
                createdAt: assessedAt,
            },
            {
                applicationId,
                stageId,
                actorType: "SYSTEM",
                actionType: transition.actionType,
                fromStageId: advanced ? stageId : null,
                toStageId: advanced ? transition.currentStageId : null,
                fromStatus: "BERJALAN",
                toStatus: transition.status,
                reason: decisionReason,
                createdAt: new Date(assessedAt.getTime() + 1),
            },
        ],
    });

    return { assessment, application };
}