import { describe, expect, it } from "vitest";
import { describeAuditLog, getStageStatus } from "@/lib/recruiter-application";
import type { AuditLog } from "@/types/recruiter";

describe("getStageStatus", () => {
  it.each([
    ["LOLOS", "BERJALAN", { id: "tahap-1", decision: "LOLOS", progressStatus: "DINILAI" }],
    ["TIDAK_LOLOS", "GUGUR", { id: "tahap-2", decision: "TIDAK_LOLOS", progressStatus: "DINILAI" }],
    ["PERLU_DINILAI_ULANG", "BERJALAN", { id: "tahap-2", decision: "TIDAK_LOLOS", progressStatus: "DINILAI" }],
    ["MENUNGGU_PENILAIAN", "BERJALAN", { id: "tahap-2", decision: null, progressStatus: "MENUNGGU_PENILAIAN" }],
    ["BELUM_KIRIM", "BERJALAN", { id: "tahap-2", decision: null, progressStatus: "BELUM_KIRIM" }],
    ["TERKUNCI", "BERJALAN", { id: "tahap-3", decision: null, progressStatus: "BELUM_KIRIM" }],
    ["TIDAK_DILANJUTKAN", "GUGUR", { id: "tahap-3", decision: null, progressStatus: "BELUM_KIRIM" }],
  ] as const)("menghasilkan %s saat lamaran %s", (expected, status, stage) => {
    expect(getStageStatus({ id: "lamaran-1", status, currentStageId: "tahap-2" }, stage)).toBe(expected);
  });
});

describe("describeAuditLog", () => {
  const log: AuditLog = {
    id: "log-1",
    actorType: "RECRUITER",
    actor: { name: "Nadia Kusuma" },
    actionType: "APPLICATION_REACTIVATED",
    stage: { title: "Teknis" },
    fromStage: null,
    toStage: null,
    fromStatus: "Gugur",
    toStatus: "Berjalan",
    reason: "Salah input nilai.",
    createdAt: "2026-12-22T10:05:00Z",
  };

  it("menampilkan nama recruiter, tahap, dan perubahan status", () => {
    expect(describeAuditLog(log)).toEqual({
      title: "Nadia Kusuma · Tahap Teknis",
      from: "Gugur",
      to: "Berjalan",
    });
  });

  it("menampilkan nama tahap asal dan tujuan saat kandidat naik tahap", () => {
    expect(describeAuditLog({
      ...log,
      actorType: "SYSTEM",
      actor: null,
      actionType: "STAGE_ADVANCED",
      fromStage: { title: "Penyaringan" },
      toStage: { title: "Teknis" },
      fromStatus: "Berjalan",
    })).toEqual({ title: "Sistem · Perpindahan tahap", from: "Penyaringan", to: "Teknis" });
  });

  it("tidak mengulang kata Tahap untuk nama tahap bawaan Milestone 1", () => {
    expect(describeAuditLog({ ...log, stage: { title: "Tahap 1" } }).title).toBe("Nadia Kusuma · Tahap 1");
  });
});
