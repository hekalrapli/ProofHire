import { getStageProgress } from "@/lib/stage-progression";
import { applicationExists, findApplicationSummary } from "@/repositories/applications";
import { reactivateRejectedApplication } from "@/repositories/applications";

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

const reactivationErrors = {
    APPLICATION_NOT_FOUND: [404, "Lamaran tidak ditemukan."],
    FORBIDDEN: [403, "Tantangan ini bukan milik Anda."],
    NOT_REJECTED: [409, "Hanya lamaran GUGUR yang bisa diaktifkan kembali."],
    REACTIVATION_CONFLICT: [409, "Tahap lamaran tidak tersedia atau data berubah. Muat ulang."],
} as const;

export async function reactivateApplication(id: string, recruiterId: string, reason: string) {
    const result = await reactivateRejectedApplication(id, recruiterId, reason);

    if (result.code) {
        const [status, message] = reactivationErrors[result.code];
        return { status, error: { code: result.code, message } };
    }

    const { application, auditLog } = result.data;
    return {
        status: 200,
        data: {
            application,
            auditLog: {
                ...auditLog,
                fromStatus: auditStatusLabels.get(auditLog.fromStatus) ?? auditLog.fromStatus,
                toStatus: auditStatusLabels.get(auditLog.toStatus) ?? auditLog.toStatus,
            },
        },
    };
}