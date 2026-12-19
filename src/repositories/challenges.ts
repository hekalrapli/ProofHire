import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CreateChallengeInput, CreateSubmissionInput } from "@/validators/challenges";

export function createChallenge(recruiterId: string, input: CreateChallengeInput) {
    const { instructions, criteria, ...challenge } = input;

    return prisma.challenge.create({
        data: {
            ...challenge,
            recruiterId,
            stages: {
                create: {
                    instructions,
                    criteria: {
                        create: criteria.map((criterion, orderIndex) => ({
                            ...criterion,
                            orderIndex,
                        })),
                    },
                },
            },
        },
        select: {
            id: true,
            title: true,
            targetRole: true,
            description: true,
            createdAt: true,
            stages: {
                select: {
                    id: true,
                    stageNumber: true,
                    title: true,
                    instructions: true,
                    criteria: {
                        orderBy: { orderIndex: "asc" },
                        select: { id: true, name: true, weight: true, orderIndex: true },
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

export function findRecruiterChallenges(recruiterId: string) {
    return prisma.challenge.findMany({
        where: { recruiterId },
        orderBy: { createdAt: "desc" },
        select: {
            ...listFields,
            stages: {
                where: { stageNumber: 1 },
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
            applications: {
                where: { candidateId },
                select: {
                    submissions: {
                        where: { stage: { stageNumber: 1 } },
                        take: 1,
                        select: { id: true },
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
            stages: {
                where: { stageNumber: 1 },
                select: stageFields,
            },
            applications: {
                where: { candidateId },
                select: {
                    id: true,
                    createdAt: true,
                    submissions: {
                        where: { stage: { challengeId: id, stageNumber: 1 } },
                        select: submissionFields,
                    },
                },
            },
        },
    });
}

export function findRecruiterChallengeDetail(id: string, recruiterId: string) {
    return prisma.challenge.findFirst({
        where: { id, recruiterId },
        select: {
            ...detailFields,
            stages: {
                where: { stageNumber: 1 },
                select: {
                    ...stageFields,
                    criteria: {
                        orderBy: { orderIndex: "asc" },
                        select: { id: true, name: true, weight: true, orderIndex: true },
                    },
                    submissions: {
                        where: { application: { challengeId: id } },
                        orderBy: { submittedAt: "desc" },
                        select: {
                            ...submissionFields,
                            application: {
                                select: {
                                    candidate: { select: { id: true, name: true, email: true } },
                                },
                            },
                            assessment: {
                                select: {
                                    id: true,
                                    finalScore: true,
                                    assessedAt: true,
                                    scores: { select: { criterionId: true, score: true } },
                                },
                            },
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
            data: { challengeId, candidateId },
            select: { id: true, challengeId: true, candidateId: true, createdAt: true },
        });
    } catch (error) {
        if (isDuplicate(error)) return null;
        throw error;
    }
}

export function findSubmissionTarget(challengeId: string, candidateId: string) {
    return prisma.challenge.findUnique({
        where: { id: challengeId },
        select: {
            applications: { where: { candidateId }, select: { id: true } },
            stages: { where: { stageNumber: 1 }, select: { id: true } },
        },
    });
}

export async function createSubmission(
    applicationId: string,
    stageId: string,
    input: CreateSubmissionInput
) {
    try {
        return await prisma.submission.create({
            data: { applicationId, stageId, ...input },
            select: { ...submissionFields, applicationId: true, stageId: true },
        });
    } catch (error) {
        if (isDuplicate(error)) return null;
        throw error;
    }
}