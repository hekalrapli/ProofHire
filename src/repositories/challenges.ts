import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type {
    CreateChallengeInput,
    CreateSubmissionInput,
    UpdateChallengeInput,
} from "@/validators/challenges";

export function createChallenge(recruiterId: string, input: CreateChallengeInput) {
    const { stages, ...challenge } = input;

    return prisma.challenge.create({
        data: {
            ...challenge,
            recruiterId,
            stages: {
                create: stages.map(({ criteria, ...stage }, index) => ({
                    ...stage,
                    stageNumber: index + 1,
                    criteria: {
                        create: criteria.map((criterion, orderIndex) => ({
                            ...criterion,
                            orderIndex,
                        })),
                    },
                })),
            },
        },
        select: {
            id: true,
            title: true,
            targetRole: true,
            description: true,
            createdAt: true,
            stages: {
                orderBy: { stageNumber: "asc" },
                select: {
                    id: true,
                    stageNumber: true,
                    title: true,
                    instructions: true,
                    passingThreshold: true,
                    criteria: {
                        orderBy: { orderIndex: "asc" },
                        select: { id: true, name: true, weight: true, minScore: true, orderIndex: true },
                    },
                },
            },
        },
    });
}

const listFields = {
    id: true,
    title: true,
    targetRole: true,
    createdAt: true,
} as const;

const applicationFields = {
    id: true,
    createdAt: true,
    status: true,
    currentStageId: true,
} as const;

export function findRecruiterChallenges(recruiterId: string) {
    return prisma.challenge.findMany({
        where: { recruiterId },
        orderBy: { createdAt: "desc" },
        select: {
            ...listFields,
            stages: {
                orderBy: { stageNumber: "asc" },
                select: { _count: { select: { submissions: true } } },
            },
        },
    });
}

export function findCandidateChallenges(candidateId: string) {
    return prisma.challenge.findMany({
        orderBy: { createdAt: "desc" },
        select: {
            ...listFields,
            stages: {
                orderBy: { stageNumber: "asc" },
                select: { id: true, stageNumber: true },
            },
            applications: {
                where: { candidateId },
                select: {
                    ...applicationFields,
                    submissions: {
                        select: {
                            stageId: true,
                            assessment: { select: { id: true } },
                        },
                    },
                },
            },
        },
    });
}

const detailFields = {
    id: true,
    title: true,
    targetRole: true,
    description: true,
} as const;

const stageFields = {
    id: true,
    stageNumber: true,
    title: true,
    instructions: true,
} as const;

const submissionFields = {
    id: true,
    repositoryUrl: true,
    summary: true,
    submittedAt: true,
} as const;

export function findCandidateChallengeDetail(id: string, candidateId: string) {
    return prisma.challenge.findUnique({
        where: { id },
        select: {
            ...detailFields,
            stages: { orderBy: { stageNumber: "asc" }, select: stageFields },
            applications: {
                where: { candidateId },
                select: {
                    ...applicationFields,
                    submissions: {
                        where: { stage: { challengeId: id } },
                        select: {
                            ...submissionFields,
                            stageId: true,
                            assessment: {
                                select: {
                                    id: true,
                                    decision: true,
                                    decisionReason: true,
                                    scores: {
                                        orderBy: { criterion: { orderIndex: "asc" } },
                                        select: {
                                            score: true,
                                            criterion: { select: { name: true } },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        },
    });
}

const stageOrderLockedWhere: Prisma.ApplicationWhereInput = {
    OR: [
        { status: "DITERIMA" },
        { currentStage: { is: { stageNumber: { gt: 1 } } } },
        { submissions: { some: { stage: { stageNumber: { gt: 1 } } } } },
        {
            auditLogs: {
                some: {
                    actionType: {
                        in: ["STAGE_ADVANCED", "APPLICATION_ACCEPTED"],
                    },
                },
            },
        },
    ],
};

export function findRecruiterChallengeDetail(id: string, recruiterId: string) {
    return prisma.challenge.findFirst({
        where: { id, recruiterId },
        select: {
            ...detailFields,
            applications: {
                where: stageOrderLockedWhere,
                take: 1,
                select: { id: true },
            },
            stages: {
                orderBy: { stageNumber: "asc" },
                select: {
                    ...editableStageFields,
                    submissions: {
                        where: { application: { challengeId: id } },
                        orderBy: { submittedAt: "desc" },
                        select: {
                            ...submissionFields,
                            applicationId: true,
                            application: {
                                select: {
                                    status: true,
                                    currentStageId: true,
                                    candidate: { select: { id: true, name: true, email: true } },
                                },
                            },
                            assessment: {
                                select: {
                                    id: true,
                                    finalScore: true,
                                    assessedAt: true,
                                    decision: true,
                                    decisionReason: true,
                                    scores: { select: { criterionId: true, score: true } },
                                },
                            },
                            aiSummary: true,
                        },
                    },
                },
            },
        },
    });
}

export async function challengeExists(id: string) {
    const challenge = await prisma.challenge.findUnique({
        where: { id },
        select: { id: true },
    });

    return challenge !== null;
}

function isDuplicate(error: unknown) {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function createApplication(challengeId: string, candidateId: string) {
    try {
        return await prisma.application.create({
            data: {
                challenge: { connect: { id: challengeId } },
                candidate: { connect: { id: candidateId } },
                currentStage: {
                    connect: { challengeId_stageNumber: { challengeId, stageNumber: 1 } },
                },
            },
            select: {
                id: true, challengeId: true, candidateId: true, createdAt: true,
                status: true, currentStageId: true,
            },
        });
    } catch (error) {
        if (isDuplicate(error)) return null;
        throw error;
    }
}

export async function createSubmission(
    challengeId: string,
    candidateId: string,
    input: CreateSubmissionInput
) {
    try {
        return await prisma.$transaction(async (tx) => {
            const challenge = await tx.challenge.findUnique({
                where: { id: challengeId },
                select: {
                    applications: {
                        where: { candidateId },
                        select: {
                            id: true,
                            status: true,
                            currentStage: {
                                select: { id: true, challengeId: true, stageNumber: true },
                            },
                        },
                    },
                },
            });

            if (!challenge) return { code: "CHALLENGE_NOT_FOUND" } as const;

            const [application] = challenge.applications;
            if (!application) return { code: "NOT_APPLIED" } as const;
            if (application.status !== "BERJALAN") {
                return { code: "APPLICATION_NOT_ACTIVE" } as const;
            }

            const stage = application.currentStage;
            if (!stage || stage.challengeId !== challengeId.toLowerCase()) {
                return { code: "STAGE_NOT_ACTIVE" } as const;
            }

            const targetsActiveStage = input.stageId
                ? input.stageId === stage.id
                : stage.stageNumber === 1;

            if (!targetsActiveStage) return { code: "STAGE_NOT_ACTIVE" } as const;

            const submission = await tx.submission.create({
                data: {
                    applicationId: application.id,
                    stageId: stage.id,
                    repositoryUrl: input.repositoryUrl,
                    summary: input.summary,
                },
                select: { ...submissionFields, applicationId: true, stageId: true },
            });

            await tx.applicationAuditLog.create({
                data: {
                    applicationId: application.id,
                    stageId: stage.id,
                    actorType: "SYSTEM",
                    actionType: "SUBMISSION_CREATED",
                    fromStatus: "BELUM_KIRIM",
                    toStatus: "MENUNGGU_PENILAIAN",
                    reason: "Kandidat mengirim karya.",
                },
            });

            return { data: submission };
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
        if (isDuplicate(error)) return { code: "ALREADY_SUBMITTED" } as const;
        if (error instanceof Prisma.PrismaClientKnownRequestError &&
            ["P2003", "P2034"].includes(error.code)) {
            return { code: "SUBMISSION_CONFLICT" } as const;
        }
        throw error;
    }
}

const editableStageFields = {
    ...stageFields,
    passingThreshold: true,
    rubricLockedAt: true,
    criteria: {
        orderBy: { orderIndex: "asc" },
        select: { id: true, name: true, weight: true, minScore: true, orderIndex: true },
    },
} as const;

function hasLockedRubric(stage: { rubricLockedAt: Date | null; submissions: { id: string }[] }) {
    return stage.rubricLockedAt !== null || stage.submissions.length > 0;
}

export async function updateChallenge(id: string, recruiterId: string, input: UpdateChallengeInput) {
    try {
        return await prisma.$transaction(async (tx) => {
            const current = await tx.challenge.findUnique({
                where: { id },
                select: {
                    recruiterId: true,
                    stages: {
                        orderBy: { stageNumber: "asc" },
                        select: {
                            ...editableStageFields,
                            _count: { select: { submissions: true } },
                            submissions: {
                                where: { assessment: { isNot: null } },
                                take: 1,
                                select: { id: true },
                            },
                        },
                    },
                },
            });

            if (!current) return { code: "CHALLENGE_NOT_FOUND" } as const;
            if (current.recruiterId !== recruiterId) return { code: "FORBIDDEN" } as const;

            const { stages, ...changes } = input;
            if (stages) {
                const currentById = new Map(current.stages.map((stage) => [stage.id, stage]));
                const retainedIds = stages.flatMap(({ id }) => id ? [id] : []);
                const retained = new Set(retainedIds);
                if (retained.size !== retainedIds.length || retainedIds.some((id) => !currentById.has(id))) {
                    return { code: "VALIDATION_ERROR" } as const;
                }

                const removed = current.stages.filter(({ id }) => !retained.has(id));
                const oldFirst = current.stages[0];
                const firstChanges = !oldFirst || stages[0].id !== oldFirst.id;
                const orderChanges = stages.length !== current.stages.length ||
                    stages.some((stage, index) => stage.id !== current.stages[index]?.id ||
                        current.stages[index].stageNumber !== index + 1);

                if (orderChanges) {
                    const advanced = await tx.application.findFirst({
                        where: { challengeId: id, ...stageOrderLockedWhere },
                        select: { id: true },
                    });
                    if (advanced) return { code: "STAGE_ORDER_LOCKED" } as const;
                }

                const edits = stages.map(({ id, criteria, ...fields }) => {
                    const old = id ? currentById.get(id) : undefined;
                    const criteriaChange = !old || criteria.length !== old.criteria.length ||
                        criteria.some((criterion, index) => {
                            const previous = old.criteria[index];
                            return criterion.name !== previous.name ||
                                criterion.weight !== previous.weight ||
                                criterion.minScore !== previous.minScore;
                        });
                    return { old, fields, criteria, criteriaChange };
                });

                if (removed.some(hasLockedRubric) || edits.some(({ old, fields, criteriaChange }) =>
                    old && hasLockedRubric(old) &&
                    (criteriaChange || Number(old.passingThreshold) !== fields.passingThreshold)
                )) {
                    return { code: "RUBRIC_LOCKED" } as const;
                }

                if (removed.some(({ _count }) => _count.submissions > 0) ||
                    (firstChanges && oldFirst && oldFirst._count.submissions > 0)) {
                    return { code: "STAGE_IN_USE" } as const;
                }

                if (orderChanges) {
                    // Kosongkan nomor tujuan sebelum penomoran ulang agar unique constraint aman.
                    await tx.stage.updateMany({
                        where: { challengeId: id },
                        data: { stageNumber: { increment: Math.max(
                                    current.stages.at(-1)?.stageNumber ?? 0, stages.length,
                                ) } },
                    });
                }

                for (const [index, { old, fields, criteria, criteriaChange }] of edits.entries()) {
                    const data = { ...fields, stageNumber: index + 1 };
                    const rows = criteria.map((criterion, orderIndex) => ({ ...criterion, orderIndex }));
                    if (old && criteriaChange) {
                        await tx.criterion.deleteMany({ where: { stageId: old.id } });
                    }

                    const saved = old
                        ? await tx.stage.update({
                            where: { id: old.id },
                            data: criteriaChange ? { ...data, criteria: { create: rows } } : data,
                            select: { id: true },
                        })
                        : await tx.stage.create({
                            data: { ...data, challengeId: id, criteria: { create: rows } },
                            select: { id: true },
                        });

                    if (index === 0 && firstChanges) {
                        await tx.application.updateMany({
                            where: {
                                challengeId: id,
                                status: "BERJALAN",
                                OR: [{ currentStageId: oldFirst?.id ?? null }, { currentStageId: null }],
                            },
                            data: { currentStageId: saved.id },
                        });
                    }
                }

                if (removed.length > 0) {
                    await tx.stage.deleteMany({ where: { id: { in: removed.map(({ id }) => id) } } });
                }
            }

            if (Object.keys(changes).length > 0) {
                await tx.challenge.update({ where: { id }, data: changes });
            }

            const updated = await tx.challenge.findUniqueOrThrow({
                where: { id },
                select: {
                    ...detailFields,
                    stages: { orderBy: { stageNumber: "asc" }, select: editableStageFields },
                },
            });

            return {
                data: {
                    ...updated,
                    stages: updated.stages.map(({ passingThreshold, ...stage }) => ({
                        ...stage,
                        passingThreshold: Number(passingThreshold),
                    })),
                },
            };
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError &&
            ["P2002", "P2003", "P2034"].includes(error.code)) {
            return { code: "EDIT_CONFLICT" } as const;
        }
        throw error;
    }
}