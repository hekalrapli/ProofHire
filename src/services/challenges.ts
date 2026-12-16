import {
    challengeExists,
    createChallenge,
    findCandidateChallengeDetail,
    findCandidateChallenges,
    findRecruiterChallengeDetail,
    findRecruiterChallenges,
} from "@/repositories/challenges";
import type { CreateChallengeInput } from "@/validators/challenges";
import type { Role } from "@prisma/client"

export async function createChallengeWithRubric(
    recruiterId: string,
    input: CreateChallengeInput
) {
    const total = input.criteria.reduce((sum, criterion) => sum + criterion.weight, 0);
    if (total !== 100 || input.criteria.some(criterion => criterion.weight <= 0)) {
        return null;
    }

    const { stages: [stage], ...challenge } = await createChallenge(recruiterId, input);
    return { ...challenge, stage };
}

export async function listChallenges(user: { id: string; role: Role }) {
    if (user.role === "RECRUITER") {
        const challenges = await findRecruiterChallenges(user.id);

        return challenges.map(({ stages, ...challenge }) => ({
            ...challenge,
            submissionCount: stages[0]?._count.submissions ?? 0,
        }));
    }

    const challenges = await findCandidateChallenges(user.id);

    return challenges.map(({ applications, ...challenge }) => {
        const application = applications[0];
        let applicationStatus = "NOT_APPLIED";

        if (application) {
            applicationStatus = application.submissions.length ? "SUBMITTED" : "APPLIED";
        }

        return { ...challenge, applicationStatus };
    });
}

export async function getChallengeDetail(id: string, user: { id: string; role: Role }) {
    if (user.role === "CANDIDATE") {
        const result = await findCandidateChallengeDetail(id, user.id);
        if (!result) return { status: 404 } as const;

        const { stages: [stage], applications: [application], ...challenge } = result;
        if (!stage) throw new Error("Tantangan tidak punya Tahap 1.");

        return {
            status: 200,
            data: {
                ...challenge,
                stage,
                application: application
                    ? { id: application.id, createdAt: application.createdAt }
                    : null,
                submission: application?.submissions[0] ?? null,
            },
        } as const;
    }

    const result = await findRecruiterChallengeDetail(id, user.id);
    if (!result) {
        return { status: (await challengeExists(id)) ? 403 : 404 } as const;
    }

    const { stages: [stage], ...challenge } = result;
    if (!stage) throw new Error("Tantangan tidak punya Tahap 1.");

    const { submissions, ...stageDetail } = stage;

    return {
        status: 200,
        data: {
            ...challenge,
            stage: stageDetail,
            submissions: submissions.map(({ application, assessment, ...submission }) => ({
                ...submission,
                candidate: application.candidate,
                assessment: assessment
                    ? { ...assessment, finalScore: Number(assessment.finalScore) }
                    : null,
            })),
        },
    } as const;
}