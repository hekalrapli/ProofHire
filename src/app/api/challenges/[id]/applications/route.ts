import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fail, requireUser } from "@/lib/api-auth";
import { applyToChallenge } from "@/services/challenges";

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const auth = await requireUser(request, {
            role: "CANDIDATE",
            forbiddenMessage: "Hanya Kandidat yang bisa melamar.",
        });

        if (!auth.ok) return auth.response;

        const { user } = auth;

        const { id } = await params;
        if (!z.uuid().safeParse(id).success) {
            return fail(404, "CHALLENGE_NOT_FOUND", "Tantangan tidak ditemukan.");
        }

        const { status, ...body } = await applyToChallenge(id, user.id);
        return NextResponse.json(body, { status });
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Gagal melamar tantangan.");
    }
}