import { getStageProgress } from "@/lib/stage-progression";
import { applicationExists, findApplicationSummary } from "@/repositories/applications";

const auditStatusLabels = new Map([
    ["BELUM_KIRIM", "Belum kirim karya"],
    ["MENUNGGU_PENILAIAN", "Menunggu penilaian"],
    ["DINILAI", "Dinilai"],
    ["BERJALAN", "Berjalan"],
    ["GUGUR", "Gugur"],
    ["DITERIMA", "Diterima"],
]);

export async function getApplicationSummary(id: string, recruiterId: string) {
    const result = await findApplicationSummary(id, recruiterId);

    if (!result) {
        if (await applicationExists(id)) return { status: 403 } as const;
        return { status: 404 } as const;
    }

    const { candidate, challenge: { stages, ...challenge }, auditLogs } = result;

    return {
        status: 200,
        data: {
            application: {
                id: result.id,
                status: result.status,
                currentStageId: result.currentStageId,
            },
            candidate,
            challenge,
            stages: stages.map(({ submissions: [submission], criteria, passingThreshold, ...stage }) => {
                const assessment = submission?.assessment;
                const scoresById = new Map(
                    assessment?.scores.map(({ criterionId, score }) => [criterionId, score]),
                );

                return {
                    ...stage,
                    passingThreshold: Number(passingThreshold),
                    progressStatus: getStageProgress(submission ?? null),
                    decision: assessment?.decisionReason.trim() ? assessment.decision : null,
                    finalScore: assessment ? Number(assessment.finalScore) : null,
                    criteria: criteria.map((criterion) => ({
                        ...criterion,
                        score: scoresById.get(criterion.id) ?? null,
                    })),
                };
            }),
            auditLogs: auditLogs.map((log) => ({
                ...log,
                fromStatus: auditStatusLabels.get(log.fromStatus) ?? log.fromStatus,
                toStatus: auditStatusLabels.get(log.toStatus) ?? log.toStatus,
            })),
        },
    } as const;
}