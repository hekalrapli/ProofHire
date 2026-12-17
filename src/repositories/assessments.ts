import { prisma } from "@/lib/prisma";
import type { AssessSubmissionInput } from "@/validators/assessments";

export function findSubmissionForAssessment(id: string) {
    return prisma.submission.findUnique({
        where: { id },
        select: {
            stage: {
                select: {
                    challenge: { select: { recruiterId: true } },
                    criteria: {
                        orderBy: { orderIndex: "asc" },
                        select: { id: true, name: true, weight: true },
                    },
                },
            },
        },
    });
}

export function saveAssessment(
    submissionId: string,
    recruiterId: string,
    finalScore: number,
    scores: AssessSubmissionInput["scores"]
) {
    return prisma.$transaction(async (tx) => {
        const assessedAt = new Date();
        const assessment = await tx.assessment.upsert({
            where: { submissionId },
            create: { submissionId, recruiterId, finalScore, assessedAt },
            update: { recruiterId, finalScore, assessedAt },
            select: {
                id: true,
                submissionId: true,
                recruiterId: true,
                assessedAt: true,
            },
        });

        for (const { criterionId, score } of scores) {
            await tx.assessmentScore.upsert({
                where: {
                    assessmentId_criterionId: { assessmentId: assessment.id, criterionId },
                },
                create: { assessmentId: assessment.id, criterionId, score },
                update: { score },
            });
        }

        return assessment;
    });
}
