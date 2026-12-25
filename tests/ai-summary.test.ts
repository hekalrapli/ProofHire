import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/submissions/[id]/ai-summary/route";
import { generateSubmissionSummary } from "@/lib/gemini-summary";

const mocks = vi.hoisted(() => ({
    requireUser: vi.fn(),
    findSubmission: vi.fn(),
    createMany: vi.fn(),
    findCache: vi.fn(),
    upsert: vi.fn(),
}));

vi.mock("@/lib/api-auth", () => ({
    requireUser: mocks.requireUser,
    fail: (status: number, code: string, message: string) =>
        Response.json({ error: { code, message } }, { status }),
}));

vi.mock("@/lib/prisma", () => ({
    prisma: {
        submission: { findUnique: mocks.findSubmission },
        submissionAiSummary: {
            createMany: mocks.createMany,
            findUniqueOrThrow: mocks.findCache,
            upsert: mocks.upsert,
        },
    },
}));

const fetchMock = vi.fn<typeof fetch>();
const submissionId = "53e10a2f-7b66-4aea-b0aa-7d26427350fa";
const repositoryUrl = "https://github.com/example/demo";
const readmeUrl = "https://api.github.com/repos/example/demo/readme";
const originalSummary = "Aplikasi antrean demo.";
const content = {
    techStack: ["Next.js"],
    claimedFeatures: ["Antrean"],
    needsVerification: [],
};
const saved = {
    ...content,
    id: "cached",
    submissionId,
    modelName: "gemini-3.5-flash-lite",
    generatedAt: new Date("2026-12-25T10:00:00.000Z"),
};

function geminiOk() {
    return Response.json({
        candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(content) }] } }],
    });
}

function findSubmission(aiSummary: typeof saved | null = null, recruiterId = "owner") {
    mocks.findSubmission.mockResolvedValue({
        repositoryUrl,
        summary: originalSummary,
        aiSummary,
        application: { challenge: { recruiterId } },
    });
}

function post(body: unknown) {
    const request = new NextRequest(`http://localhost/api/submissions/${submissionId}/ai-summary`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    return POST(request, { params: Promise.resolve({ id: submissionId }) });
}

beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("GEMINI_MODEL", "gemini-3.5-flash-lite");
    mocks.requireUser.mockResolvedValue({ ok: true, user: { id: "owner" } });
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe("Gemini summary", () => {
    it("mencoba README master dan retry Gemini dalam satu deadline 8 detik", async () => {
        const timeout = vi.spyOn(AbortSignal, "timeout");
        fetchMock
            .mockResolvedValueOnce(new Response(null, { status: 404 }))
            .mockResolvedValueOnce(new Response("# Demo Next.js"))
            .mockResolvedValueOnce(new Response(null, { status: 503 }))
            .mockResolvedValueOnce(geminiOk());

        const result = await generateSubmissionSummary(repositoryUrl, originalSummary);

        expect(result).toMatchObject(content);
        expect(fetchMock.mock.calls.map(([url]) => url).slice(0, 2)).toEqual([
            `${readmeUrl}?ref=main`, `${readmeUrl}?ref=master`,
        ]);
        expect(fetchMock).toHaveBeenCalledTimes(4);
        expect(timeout.mock.calls).toEqual([[2_500], [8_000]]);
        expect(fetchMock.mock.calls[2][1]?.signal).toBe(fetchMock.mock.calls[3][1]?.signal);
    });

    it("tetap merangkum teks kandidat ketika README tidak tersedia", async () => {
        fetchMock
            .mockResolvedValueOnce(new Response(null, { status: 404 }))
            .mockResolvedValueOnce(new Response(null, { status: 404 }))
            .mockResolvedValueOnce(geminiOk());

        const result = await generateSubmissionSummary(repositoryUrl, originalSummary);

        expect(result?.needsVerification).toContain("README repositori belum bisa diverifikasi.");
        const request = JSON.parse(String(fetchMock.mock.calls[2][1]?.body));
        expect(JSON.parse(request.contents[0].parts[0].text)).toEqual({
            readme: null, candidateSummary: originalSummary,
        });
    });

    it("menghentikan Gemini ketika deadline habis", async () => {
        const controller = new AbortController();
        const nativeTimeout = AbortSignal.timeout.bind(AbortSignal);
        vi.spyOn(AbortSignal, "timeout").mockImplementation(
            (ms) => ms === 8_000 ? controller.signal : nativeTimeout(ms),
        );
        fetchMock
            .mockResolvedValueOnce(new Response("# Demo"))
            .mockImplementationOnce(async () => {
                controller.abort();
                throw controller.signal.reason;
            });

        expect(await generateSubmissionSummary(repositoryUrl, originalSummary)).toBeNull();
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
});

describe("POST /api/submissions/:id/ai-summary", () => {
    it("membuat cache dan mengembalikan hasil Gemini", async () => {
        findSubmission();
        fetchMock.mockResolvedValueOnce(new Response("# Demo")).mockResolvedValueOnce(geminiOk());
        mocks.createMany.mockResolvedValue({ count: 1 });
        mocks.findCache.mockResolvedValue(saved);

        const response = await post({ regenerate: false });

        expect(response.status).toBe(200);
        expect((await response.json()).data).toEqual({
            status: "AVAILABLE", cached: false,
            summary: { ...content, generatedAt: saved.generatedAt.toISOString() },
        });
        expect(mocks.createMany).toHaveBeenCalledWith({
            data: [expect.objectContaining({ ...content, submissionId })],
            skipDuplicates: true,
        });
    });

    it("memakai cache tanpa memanggil Gemini", async () => {
        findSubmission(saved);

        const response = await post({ regenerate: false });

        expect(response.status).toBe(200);
        expect((await response.json()).data).toMatchObject({ status: "AVAILABLE", cached: true });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("memperbarui cache ketika regenerate berhasil", async () => {
        findSubmission(saved);
        fetchMock.mockResolvedValueOnce(new Response("# Demo")).mockResolvedValueOnce(geminiOk());
        const refreshed = { ...saved, generatedAt: new Date("2026-12-25T10:01:00.000Z") };
        mocks.upsert.mockResolvedValue(refreshed);

        const response = await post({ regenerate: true });

        expect(response.status).toBe(200);
        expect((await response.json()).data).toMatchObject({
            status: "AVAILABLE", cached: false,
            summary: { generatedAt: refreshed.generatedAt.toISOString() },
        });
        expect(mocks.upsert).toHaveBeenCalledTimes(1);
    });

    it("mengembalikan fallback 200 dan menjaga cache lama saat Gemini gagal setelah retry", async () => {
        findSubmission(saved);
        fetchMock
            .mockResolvedValueOnce(new Response("# Demo"))
            .mockResolvedValueOnce(new Response(null, { status: 503 }))
            .mockResolvedValueOnce(new Response(null, { status: 503 }));

        const response = await post({ regenerate: true });

        expect(response.status).toBe(200);
        expect((await response.json()).data).toEqual({
            status: "UNAVAILABLE", cached: false, message: "AI summary tidak tersedia.",
            rawSubmission: { repositoryUrl, summary: originalSummary },
        });
        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(mocks.upsert).not.toHaveBeenCalled();
        expect(mocks.createMany).not.toHaveBeenCalled();
    });

    it("menolak recruiter yang bukan pemilik", async () => {
        findSubmission(saved, "another-recruiter");

        const response = await post({ regenerate: false });

        expect(response.status).toBe(403);
        expect((await response.json()).error.code).toBe("FORBIDDEN");
        expect(fetchMock).not.toHaveBeenCalled();
    });
});