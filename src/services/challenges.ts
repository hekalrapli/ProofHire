import {
    challengeExists,
    createApplication,
    createChallenge,
    createSubmission,
    findCandidateChallengeDetail,
    findCandidateChallenges,
    findRecruiterChallengeDetail,
    findRecruiterChallenges,
    updateChallenge,
} from "@/repositories/challenges";
import type {
    CreateChallengeInput,
    CreateSubmissionInput,
    UpdateChallengeInput,
} from "@/validators/challenges";
import { mapQualitativeFeedback } from "@/lib/scoring";
import { getStageProgress } from "@/lib/stage-progression";
import type { ApplicationStatus, Role } from "@prisma/client";


function hasInvalidWeights(stages: CreateChallengeInput["stages"]) {
    return stages.some(({ criteria }) =>
        criteria.reduce((sum, criterion) => sum + criterion.weight, 0) !== 100 ||
        criteria.some(({ weight }) => weight <= 0)
    );
}

export async function createChallengeWithRubric(
    recruiterId: string,
    input: CreateChallengeInput
) {
    if (hasInvalidWeights(input.stages)) return null;

    const { stages, ...challenge } = await createChallenge(recruiterId, input);
    const resultStages = stages.map(({ passingThreshold, ...stage }) => ({
        ...stage,
        passingThreshold: Number(passingThreshold),
    }));
    return { ...challenge, stages: resultStages, stage: resultStages[0] };
}

const challengeEditErrors = {
    CHALLENGE_NOT_FOUND: [404, "Tantangan tidak ditemukan."],
    FORBIDDEN: [403, "Tantangan ini bukan milik Anda."],
    VALIDATION_ERROR: [400, "ID tahap duplikat atau tidak termasuk dalam tantangan ini."],
    RUBRIC_LOCKED: [409, "Rubrik tahap sudah terkunci."],
    STAGE_ORDER_LOCKED: [409, "Urutan tahap sudah terkunci."],
    STAGE_IN_USE: [409, "Perubahan tahap akan mengganggu kiriman yang sudah ada."],
    EDIT_CONFLICT: [409, "Data berubah saat diedit. Muat ulang lalu coba lagi."],
} as const;

export async function editChallenge(id: string, recruiterId: string, input: UpdateChallengeInput) {
    if (input.stages && hasInvalidWeights(input.stages)) {
        return reject(400, "INVALID_WEIGHT_TOTAL", "Bobot setiap tahap harus positif dan totalnya 100%.");
    }

    const result = await updateChallenge(id, recruiterId, input);
    if (result.code) {
        const [status, message] = challengeEditErrors[result.code];
        return reject(status, result.code, message);
    }

    return { status: 200, data: result.data };
}

function getApplicationSummary(
    application: {
        id: string;
        createdAt: Date;
        status: ApplicationStatus;
        currentStageId: string | null;
    } | undefined,
    stages: { id: string; stageNumber: number }[]
) {
    if (!application) return null;

    const current = stages.find(stage => stage.id === application.currentStageId);

    return {
        id: application.id,
        createdAt: application.createdAt,
        status: application.status,
        currentStageId: current?.id ?? null,
        currentStageNumber: current?.stageNumber ?? null,
        totalStages: stages.length,
    };
}

export async function listChallenges(user: { id: string; role: Role }) {
    if (user.role === "RECRUITER") {
        const challenges = await findRecruiterChallenges(user.id);

        return challenges.map(({ stages, ...challenge }) => ({
            ...challenge,
            totalStages: stages.length,
            submissionCount: stages[0]?._count.submissions ?? 0,
            totalSubmissions: stages.reduce(
                (sum, stage) => sum + stage._count.submissions,
                0
            ),
        }));
    }

    const challenges = await findCandidateChallenges(user.id);

    return challenges.map(({ stages, applications: [application], ...challenge }) => {
        const summary = getApplicationSummary(application, stages);
        const current = application?.submissions.find(
            submission => submission.stageId === summary?.currentStageId
        );
        const submittedFirstStage = application?.submissions.some(
            submission => submission.stageId === stages[0]?.id
        );

        return {
            ...challenge,
            totalStages: stages.length,
            application: summary,
            applicationStatus: !application
                ? "NOT_APPLIED"
                : submittedFirstStage
                    ? "SUBMITTED"
                    : "APPLIED",
            progressStatus: summary?.currentStageId
                ? getStageProgress(current ?? null)
                : null,
        };
    });
}

export async function getChallengeDetail(id: string, user: { id: string; role: Role }) {
    if (user.role === "CANDIDATE") {
        const result = await findCandidateChallengeDetail(id, user.id);
        if (!result) return { status: 404 } as const;

        const { stages, applications: [application], ...challenge } = result;
        const summary = getApplicationSummary(application, stages);
        const byStage = new Map(
            application?.submissions.map(submission => [submission.stageId, submission])
        );

        const details = stages.map(stage => {
            const entry = byStage.get(stage.id);
            const assessment = entry?.assessment;
            const evaluated = assessment?.decisionReason.trim() ? assessment : null;

            return {
                ...stage,
                progressStatus: getStageProgress(entry ?? null),
                decision: evaluated?.decision ?? null,
                isLocked: stage.stageNumber > (summary?.currentStageNumber ?? 1),
                submission: entry ? {
                    id: entry.id,
                    repositoryUrl: entry.repositoryUrl,
                    summary: entry.summary,
                    submittedAt: entry.submittedAt,
                } : null,
                feedback: evaluated ? mapQualitativeFeedback(evaluated.scores) : [],
            };
        });

        const firstStage = details[0];
        if (!firstStage) throw new Error("Tantangan tidak memiliki tahap.");

        return {
            status: 200,
            data: {
                ...challenge,
                application: summary,
                stages: details,
                stage: firstStage,
                submission: firstStage.submission,
            },
        } as const;
    }

    const result = await findRecruiterChallengeDetail(id, user.id);
    if (!result) {
        return { status: (await challengeExists(id)) ? 403 : 404 } as const;
    }

    const { stages, applications, ...challenge } = result;
    if (!stages.length) throw new Error("Tantangan tidak memiliki tahap.");

    const details = stages.map(({ passingThreshold, submissions, ...stage }) => ({
        ...stage,
        passingThreshold: Number(passingThreshold),
        isRubricLocked: stage.rubricLockedAt !== null ||
            submissions.some(submission => submission.assessment !== null),
        submissions: submissions.map(({ application, assessment, ...submission }) => ({
            ...submission,
            candidate: application.candidate,
            applicationStatus: application.status,
            currentStageId: application.currentStageId,
            assessment: assessment ? {
                ...assessment,
                finalScore: Number(assessment.finalScore),
                decision: assessment.decisionReason.trim() ? assessment.decision : null,
            } : null,
        })),
    }));

    const { submissions, ...stage } = details[0];

    return {
        status: 200,
        data: {
            ...challenge,
            stageOrderLocked: applications.length > 0,
            stages: details,
            stage,
            submissions,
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

const submissionErrors = {
    CHALLENGE_NOT_FOUND: [404, "Tantangan tidak ditemukan."],
    NOT_APPLIED: [400, "Lamar tantangan sebelum mengirim karya."],
    APPLICATION_NOT_ACTIVE: [409, "Lamaran sudah tidak berjalan."],
    STAGE_NOT_ACTIVE: [409, "Karya hanya bisa dikirim ke tahap aktif."],
    ALREADY_SUBMITTED: [409, "Anda sudah mengirim karya untuk tahap ini."],
    SUBMISSION_CONFLICT: [409, "Data tahap berubah. Muat ulang lalu coba lagi."],
} as const;

export async function submitChallengeWork(
    challengeId: string,
    candidateId: string,
    input: CreateSubmissionInput
) {
    const result = await createSubmission(challengeId, candidateId, input);
    if (result.code) {
        const [status, message] = submissionErrors[result.code];
        return reject(status, result.code, message);
    }

    return { status: 201, data: result.data };
}