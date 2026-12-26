import type { ApplicationSummary, AuditLog, StageResult } from "@/types/recruiter";

export type StageStatus =
  | "LOLOS"
  | "TIDAK_LOLOS"
  | "PERLU_DINILAI_ULANG"
  | "MENUNGGU_PENILAIAN"
  | "BELUM_KIRIM"
  | "TERKUNCI"
  | "TIDAK_DILANJUTKAN";

export function getStageStatus(
  { status, currentStageId }: ApplicationSummary["application"],
  { id, decision, progressStatus }: Pick<StageResult, "id" | "decision" | "progressStatus">,
): StageStatus {
  // Penilaian lama tetap tersimpan setelah lamaran yang gugur diaktifkan kembali.
  if (decision === "TIDAK_LOLOS" && status === "BERJALAN") return "PERLU_DINILAI_ULANG";
  if (decision) return decision;
  if (status === "GUGUR") return "TIDAK_DILANJUTKAN";
  if (progressStatus === "MENUNGGU_PENILAIAN") return "MENUNGGU_PENILAIAN";
  return id === currentStageId ? "BELUM_KIRIM" : "TERKUNCI";
}

function nameStage(stage: AuditLog["stage"]) {
  if (!stage) return "Lamaran";
  return stage.title.startsWith("Tahap ") ? stage.title : `Tahap ${stage.title}`;
}

export function describeAuditLog(log: AuditLog) {
  const actor = log.actorType === "SYSTEM" ? "Sistem" : log.actor?.name ?? "Recruiter";

  if (log.actionType === "STAGE_ADVANCED" && log.fromStage && log.toStage) {
    return {
      title: `${actor} · Perpindahan tahap`,
      from: log.fromStage.title,
      to: log.toStage.title,
    };
  }

  return {
    title: `${actor} · ${nameStage(log.stage)}`,
    from: log.fromStatus,
    to: log.toStatus,
  };
}
