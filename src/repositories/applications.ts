import { prisma } from "@/lib/prisma";

export function findApplicationSummary(id: string, recruiterId: string) {
    return prisma.application.findFirst({
        where: { id, challenge: { recruiterId } },
        select: {
            id: true,
            status: true,
            currentStageId: true,
            candidate: { select: { id: true, name: true } },
            challenge: {
                select: {
                    id: true,
                    title: true,
                    targetRole: true,
                    stages: {
                        orderBy: { stageNumber: "asc" },
                        select: {
                            id: true,
                            stageNumber: true,
                            title: true,
                            passingThreshold: true,
                            criteria: {
                                orderBy: { orderIndex: "asc" },
                                select: { id: true, name: true, weight: true, minScore: true },
                            },
                            submissions: {
                                where: { applicationId: id },
                                select: {
                                    assessment: {
                                        select: {
                                            id: true,
                                            finalScore: true,
                                            decision: true,
                                            decisionReason: true,
                                            scores: {
                                                select: { criterionId: true, score: true },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
            auditLogs: {
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                select: {
                    id: true,
                    actorType: true,
                    actor: { select: { name: true } },
                    actionType: true,
                    stage: { select: { title: true } },
                    fromStage: { select: { title: true } },
                    toStage: { select: { title: true } },
                    fromStatus: true,
                    toStatus: true,
                    reason: true,
                    createdAt: true,
                },
            },
        },
    });
}

export async function applicationExists(id: string) {
    const application = await prisma.application.findUnique({
        where: { id },
        select: { id: true },
    });

    return application !== null;
}