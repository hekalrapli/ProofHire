import type { StageDecision } from "@prisma/client";

export function resolveStageTransition(
    decision: StageDecision,
    currentStageId: string,
    nextStageId: string | null,
) {
    if (decision === "TIDAK_LOLOS") {
        return {
            status: "GUGUR",
            currentStageId,
            actionType: "APPLICATION_REJECTED",
        } as const;
    }

    if (nextStageId !== null) {
        return {
            status: "BERJALAN",
            currentStageId: nextStageId,
            actionType: "STAGE_ADVANCED",
        } as const;
    }

    return {
        status: "DITERIMA",
        currentStageId,
        actionType: "APPLICATION_ACCEPTED",
    } as const;
}

export function getStageProgress(
    submission: { assessment: { id: string } | null } | null,
): "BELUM_KIRIM" | "MENUNGGU_PENILAIAN" | "DINILAI" {
    if (!submission) return "BELUM_KIRIM";
    return submission.assessment ? "DINILAI" : "MENUNGGU_PENILAIAN";
}