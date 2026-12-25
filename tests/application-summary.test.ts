import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/applications/[id]/summary/route";
import { getSessionUser } from "@/services/auth";

const applicationQuery = vi.hoisted(() => ({
    findFirst: vi.fn(),
    findUnique: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
    prisma: { application: applicationQuery },
}));
vi.mock("@/services/auth", () => ({ getSessionUser: vi.fn() }));

const id = "12345678-1234-4234-8234-123456789abc";
const recruiterId = "recruiter-1";
const reason = "Di bawah min. score: Struktur Kode (3 < 4).";

const assessment = {
    id: "assessment-1",
    finalScore: "80.0",
    decision: "TIDAK_LOLOS",
    decisionReason: reason,
    scores: [
        { criterionId: "criterion-1", score: 5 },
        { criterionId: "criterion-2", score: 3 },
    ],
};

function makeSummary(savedAssessment = assessment) {
    return {
        id,
        status: "GUGUR",
        currentStageId: "stage-1",
        candidate: { id: "candidate-1", name: "Kandidat Test" },
        challenge: {
            id: "challenge-1",
            title: "Tantangan API",
            targetRole: "Backend Engineer",
            stages: [
                {
                    id: "stage-1",
                    stageNumber: 1,
                    title: "Penyaringan",
                    passingThreshold: "70.0",
                    criteria: [
                        { id: "criterion-1", name: "Fungsionalitas API", weight: 50, minScore: 3 },
                        { id: "criterion-2", name: "Struktur Kode", weight: 50, minScore: 4 },
                    ],
                    submissions: [{ assessment: savedAssessment }],
                },
                {
                    id: "stage-2",
                    stageNumber: 2,
                    title: "Teknis",
                    passingThreshold: "70.0",
                    criteria: [{ id: "criterion-3", name: "Pengujian", weight: 100, minScore: 3 }],
                    submissions: [],
                },
            ],
        },
        auditLogs: [
            {
                id: "audit-2",
                actionType: "APPLICATION_REJECTED",
                fromStatus: "BERJALAN",
                toStatus: "GUGUR",
                reason,
                createdAt: new Date("2026-12-24T12:00:01.000Z"),
            },
            {
                id: "audit-1",
                actionType: "ASSESSMENT_SAVED",
                fromStatus: "MENUNGGU_PENILAIAN",
                toStatus: "DINILAI",
                reason: "Penilaian disimpan.",
                createdAt: new Date("2026-12-24T12:00:00.000Z"),
            },
        ],
    };
}

function getSummary() {
    const request = new NextRequest(`http://localhost:3000/api/applications/${id}/summary`, {
        headers: { cookie: "proofhire_token=test-token" },
    });
    return GET(request, { params: Promise.resolve({ id }) });
}

describe("GET /api/applications/:id/summary", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.mocked(getSessionUser).mockResolvedValue({
            id: recruiterId,
            name: "Recruiter Test",
            email: "recruiter@example.com",
            role: "RECRUITER",
        });
    });

    it("mengirim hasil per tahap dan audit terbaru untuk recruiter pemilik", async () => {
        applicationQuery.findFirst.mockResolvedValue(makeSummary());

        const response = await getSummary();

        expect(response.status).toBe(200);
        expect(applicationQuery.findFirst).toHaveBeenCalledWith(expect.objectContaining({
            where: { id, challenge: { recruiterId } },
            select: expect.objectContaining({
                auditLogs: expect.objectContaining({
                    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                }),
            }),
        }));
        expect(applicationQuery.findUnique).not.toHaveBeenCalled();

        const { data } = await response.json();
        expect(data.application).toMatchObject({ id, status: "GUGUR", currentStageId: "stage-1" });
        expect(data.stages[0]).toMatchObject({
            finalScore: 80,
            passingThreshold: 70,
            progressStatus: "DINILAI",
            decision: "TIDAK_LOLOS",
        });
        expect(data.stages[0].criteria[1]).toMatchObject({ score: 3, minScore: 4 });
        expect(data.stages[1]).toMatchObject({ finalScore: null, progressStatus: "BELUM_KIRIM" });
        expect(data.stages[1].criteria[0].score).toBeNull();
        expect(data.auditLogs.map((log: { id: string }) => log.id)).toEqual(["audit-2", "audit-1"]);
        expect(data.auditLogs[0]).toMatchObject({
            actionType: "APPLICATION_REJECTED",
            fromStatus: "Berjalan",
            toStatus: "Gugur",
            reason,
        });
    });

    it("menyimpan progres DINILAI untuk assessment M1 tanpa keputusan M2", async () => {
        applicationQuery.findFirst.mockResolvedValue({
            ...makeSummary({ ...assessment, decision: "LOLOS", decisionReason: "" }),
            status: "BERJALAN",
            auditLogs: [],
        });

        const response = await getSummary();

        expect(response.status).toBe(200);
        const { data } = await response.json();
        expect(data.stages[0]).toMatchObject({
            progressStatus: "DINILAI",
            finalScore: 80,
            decision: null,
        });
    });

    it.each([
        { existing: { id }, status: 403, code: "FORBIDDEN" },
        { existing: null, status: 404, code: "APPLICATION_NOT_FOUND" },
    ])("mengembalikan $status $code tanpa data summary", async ({ existing, status, code }) => {
        applicationQuery.findFirst.mockResolvedValue(null);
        applicationQuery.findUnique.mockResolvedValue(existing);

        const response = await getSummary();
        const body = await response.json();

        expect(response.status).toBe(status);
        expect(body).toMatchObject({ error: { code } });
        expect(body).not.toHaveProperty("data");
    });
});