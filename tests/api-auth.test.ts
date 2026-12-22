import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { requireUser } from "@/lib/api-auth";
import { getSessionUser } from "@/services/auth";

vi.mock("@/services/auth", () => ({
    getSessionUser: vi.fn(),
}));

const candidate = {
    id: "candidate-1",
    name: "Candidate Test",
    email: "candidate@example.com",
    role: "CANDIDATE" as const,
};

const recruiter = {
    ...candidate,
    id: "recruiter-1",
    role: "RECRUITER" as const,
};

function makeRequest(token?: string) {
    return new NextRequest("http://localhost:3000/api/challenges", {
        headers: token ? { cookie: `proofhire_token=${token}` } : {},
    });
}

describe("requireUser", () => {
    beforeEach(() => {
        vi.mocked(getSessionUser).mockReset();
    });

    it("menolak request tanpa sesi dengan status 401", async () => {
        vi.mocked(getSessionUser).mockResolvedValue(null);

        const result = await requireUser(makeRequest());

        expect(getSessionUser).toHaveBeenCalledWith(undefined);
        expect(result.ok).toBe(false);

        if (!result.ok) {
            expect(result.response.status).toBe(401);
            expect(await result.response.json()).toEqual({
                error: {
                    code: "UNAUTHORIZED",
                    message: "Sesi tidak valid.",
                },
            });
        }
    });

    it("menolak token yang tidak valid", async () => {
        vi.mocked(getSessionUser).mockResolvedValue(null);

        const result = await requireUser(makeRequest("invalid-token"));

        expect(getSessionUser).toHaveBeenCalledWith("invalid-token");
        expect(result.ok).toBe(false);

        if (!result.ok) {
            expect(result.response.status).toBe(401);
        }
    });

    it("menolak role yang tidak sesuai dengan status 403", async () => {
        vi.mocked(getSessionUser).mockResolvedValue(candidate);

        const result = await requireUser(makeRequest("test-token"), {
            role: "RECRUITER",
            forbiddenMessage: "Hanya recruiter yang diperbolehkan.",
        });

        expect(result.ok).toBe(false);

        if (!result.ok) {
            expect(result.response.status).toBe(403);
            expect(await result.response.json()).toEqual({
                error: {
                    code: "FORBIDDEN",
                    message: "Hanya recruiter yang diperbolehkan.",
                },
            });
        }
    });

    it("menerima sesi valid tanpa pembatasan role", async () => {
        vi.mocked(getSessionUser).mockResolvedValue(candidate);

        const result = await requireUser(makeRequest("test-token"));

        expect(result).toEqual({
            ok: true,
            user: candidate,
        });
    });

    it("menerima pengguna dengan role yang sesuai", async () => {
        vi.mocked(getSessionUser).mockResolvedValue(recruiter);

        const result = await requireUser(makeRequest("test-token"), {
            role: "RECRUITER",
            forbiddenMessage: "Akses ditolak.",
        });

        expect(result).toEqual({
            ok: true,
            user: recruiter,
        });
    });
});