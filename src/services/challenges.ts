import {
    challengeExists,
    createApplication,
    createChallenge,
    createSubmission,
    findCandidateChallengeDetail,
    findCandidateChallenges,
    findRecruiterChallengeDetail,
    findRecruiterChallenges,
    findSubmissionTarget,
} from "@/repositories/challenges";
import type { CreateChallengeInput, CreateSubmissionInput } from "@/validators/challenges";
import type { Role } from "@prisma/client";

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

function reject(status: number, code: string, message: string) {
    return { status, error: { code, message } };
}

export async function applyToChallenge(challengeId: string, candidateId: string) {
    if (!(await challengeExists(challengeId))) {
        return reject(404, "CHALLENGE_NOT_FOUND", "Tantangan tidak ditemukan.");
    }

    const application = await createApplication(challengeId, candidateId);
    if (!application) {
        return reject(409, "ALREADY_APPLIED", "Anda sudah melamar tantangan ini.");
    }

    return { status: 201, data: application };
}

export async function submitChallengeWork(
    challengeId: string,
    candidateId: string,
    input: CreateSubmissionInput
) {
    const target = await findSubmissionTarget(challengeId, candidateId);
    if (!target) {
        return reject(404, "CHALLENGE_NOT_FOUND", "Tantangan tidak ditemukan.");
    }

    const [application] = target.applications;
    if (!application) {
        return reject(400, "NOT_APPLIED", "Lamar tantangan sebelum mengirim karya.");
    }

    const [stage] = target.stages;
    if (!stage) throw new Error("Tantangan tidak punya Tahap 1.");

    const submission = await createSubmission(application.id, stage.id, input);
    if (!submission) {
        return reject(409, "ALREADY_SUBMITTED", "Anda sudah mengirim karya untuk Tahap 1.");
    }

    return { status: 201, data: submission };
}