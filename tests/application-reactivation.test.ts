import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/applications/[id]/reactivate/route";
import { getSessionUser } from "@/services/auth";

const tx = vi.hoisted(() => ({
    application: { findUnique: vi.fn(), update: vi.fn() },
    applicationAuditLog: { create: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({
    prisma: {
        $transaction: (run: (transaction: typeof tx) => Promise<unknown>) => run(tx),
    },
}));

vi.mock("@/services/auth", () => ({ getSessionUser: vi.fn() }));

const id = "12345678-1234-4234-8234-123456789abc";
const rejected = {
    status: "GUGUR",
    currentStageId: "stage-1",
    currentStage: { challengeId: "challenge-1" },
    challenge: { id: "challenge-1", recruiterId: "recruiter-1" },
};

function post(reason: string) {
    const request = new NextRequest(`http://localhost:3000/api/applications/${id}/reactivate`, {
        method: "POST",
        headers: { cookie: "proofhire_token=test-token", "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
    });

    return POST(request, { params: Promise.resolve({ id }) });
}

describe("POST /api/applications/:id/reactivate", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.mocked(getSessionUser).mockResolvedValue({
            id: "recruiter-1",
            name: "Recruiter Test",
            email: "recruiter@example.com",
            role: "RECRUITER",
        });
    });

    it("menolak alasan kosong sebelum mengakses database", async () => {
        const response = await post("   ");

        expect(response.status).toBe(400);
        expect(await response.json()).toMatchObject({ error: { code: "VALIDATION_ERROR" } });
        expect(tx.application.findUnique).not.toHaveBeenCalled();
    });

    it.each([
        { record: null, status: 404, code: "APPLICATION_NOT_FOUND" },
        {
            record: { ...rejected, challenge: { ...rejected.challenge, recruiterId: "other" } },
            status: 403,
            code: "FORBIDDEN",
        },
        { record: { ...rejected, status: "DITERIMA" }, status: 409, code: "NOT_REJECTED" },
    ])("mengembalikan $status $code tanpa perubahan", async ({ record, status, code }) => {
        tx.application.findUnique.mockResolvedValue(record);

        const response = await post("Koreksi nilai.");

        expect(response.status).toBe(status);
        expect(await response.json()).toMatchObject({ error: { code } });
        expect(tx.application.update).not.toHaveBeenCalled();
        expect(tx.applicationAuditLog.create).not.toHaveBeenCalled();
    });

    it("mengaktifkan lamaran di tahap yang sama dan menyimpan audit", async () => {
        const application = { id, status: "BERJALAN", currentStageId: "stage-1" };
        const audit = {
            actionType: "APPLICATION_REACTIVATED",
            actorType: "RECRUITER",
            fromStatus: "GUGUR",
            toStatus: "BERJALAN",
            reason: "Koreksi nilai.",
        };
        tx.application.findUnique.mockResolvedValue(rejected);
        tx.application.update.mockResolvedValue(application);
        tx.applicationAuditLog.create.mockResolvedValue(audit);

        const response = await post("  Koreksi nilai.  ");

        expect(response.status).toBe(200);
        expect(tx.application.update).toHaveBeenCalledWith(expect.objectContaining({
            where: { id },
            data: { status: "BERJALAN" },
        }));
        expect(tx.applicationAuditLog.create).toHaveBeenCalledWith(expect.objectContaining({
            data: {
                ...audit,
                applicationId: id,
                actorId: "recruiter-1",
                stageId: "stage-1",
            },
        }));
        expect(await response.json()).toMatchObject({
            data: {
                application,
                auditLog: {
                    actionType: "APPLICATION_REACTIVATED",
                    fromStatus: "Gugur",
                    toStatus: "Berjalan",
                    reason: "Koreksi nilai.",
                },
            },
        });
    });
});