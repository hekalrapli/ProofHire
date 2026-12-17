import {
    createChallenge,
    findRecruiterChallenges,
    findCandidateChallenges,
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