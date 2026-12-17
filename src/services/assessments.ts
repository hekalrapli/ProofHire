import { findSubmissionForAssessment, saveAssessment } from "@/repositories/assessments";
import type { AssessSubmissionInput } from "@/validators/assessments";

function reject(status: number, code: string, message: string) {
    return { status, error: { code, message } };
}

export async function assessSubmission(
    submissionId: string,
    recruiterId: string,
    input: AssessSubmissionInput
) {
    const submission = await findSubmissionForAssessment(submissionId);
    if (!submission) {
        return reject(404, "SUBMISSION_NOT_FOUND", "Karya tidak ditemukan.");
    }

    if (submission.stage.challenge.recruiterId !== recruiterId) {
        return reject(403, "FORBIDDEN", "Tantangan ini bukan milik Anda.");
    }

    const { criteria } = submission.stage;
    const scoresById = new Map(input.scores.map(({ criterionId, score }) => [criterionId, score]));

    if (scoresById.size !== input.scores.length || scoresById.size !== criteria.length) {
        return reject(400, "VALIDATION_ERROR", "Isi tepat satu nilai untuk setiap kriteria.");
    }

    const scores: {
        criterionId: string;
        criterionName: string;
        weight: number;
        score: number;
    }[] = [];

    for (const { id, name, weight } of criteria) {
        const score = scoresById.get(id);
        if (score === undefined) {
            return reject(400, "VALIDATION_ERROR", "Kriteria tidak sesuai dengan rubrik.");
        }

        scores.push({ criterionId: id, criterionName: name, weight, score });
    }

    const weightedScore = scores.reduce((total, { weight, score }) => total + weight * score / 5, 0);
    const finalScore = Math.round(weightedScore * 10) / 10;
    const assessment = await saveAssessment(submissionId, recruiterId, finalScore, scores);

    return {
        status: 200,
        data: { ...assessment, finalScore, scores },
    };
}
