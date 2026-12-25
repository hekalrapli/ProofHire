import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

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

export async function reactivateRejectedApplication(
    id: string,
    recruiterId: string,
    reason: string,
) {
    try {
        return await prisma.$transaction(async (tx) => {
            const application = await tx.application.findUnique({
                where: { id },
                select: {
                    status: true,
                    currentStageId: true,
                    currentStage: { select: { challengeId: true } },
                    challenge: { select: { id: true, recruiterId: true } },
                },
            });

            if (!application) return { code: "APPLICATION_NOT_FOUND" } as const;
            if (application.challenge.recruiterId !== recruiterId) {
                return { code: "FORBIDDEN" } as const;
            }
            if (application.status !== "GUGUR") return { code: "NOT_REJECTED" } as const;
            if (application.currentStage?.challengeId !== application.challenge.id) {
                return { code: "REACTIVATION_CONFLICT" } as const;
            }

            const updated = await tx.application.update({
                where: { id },
                data: { status: "BERJALAN" },
                select: { id: true, status: true, currentStageId: true },
            });

            const auditLog = await tx.applicationAuditLog.create({
                data: {
                    applicationId: id,
                    actorType: "RECRUITER",
                    actorId: recruiterId,
                    actionType: "APPLICATION_REACTIVATED",
                    stageId: application.currentStageId,
                    fromStatus: "GUGUR",
                    toStatus: "BERJALAN",
                    reason,
                },
                select: {
                    id: true,
                    actorType: true,
                    actionType: true,
                    fromStatus: true,
                    toStatus: true,
                    reason: true,
                    createdAt: true,
                },
            });

            return { data: { application: updated, auditLog } };
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
            return { code: "REACTIVATION_CONFLICT" } as const;
        }
        throw error;
    }
}