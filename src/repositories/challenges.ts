import { prisma } from "@/lib/prisma";
import type { CreateChallengeInput } from "@/validators/challenges";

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