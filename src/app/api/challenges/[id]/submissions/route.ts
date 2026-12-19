import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/services/auth";
import { submitChallengeWork } from "@/services/challenges";
import { createSubmissionSchema } from "@/validators/challenges";

function fail(status: number, code: string, message: string) {
    return NextResponse.json({ error: { code, message } }, { status });
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getSessionUser(request.cookies.get("proofhire_token")?.value);
        if (!user) return fail(401, "UNAUTHORIZED", "Sesi tidak valid.");

        if (user.role !== "CANDIDATE") {
            return fail(403, "FORBIDDEN", "Hanya Kandidat yang bisa mengirim karya.");
        }

        const { id } = await params;
        if (!z.uuid().safeParse(id).success) {
            return fail(404, "CHALLENGE_NOT_FOUND", "Tantangan tidak ditemukan.");
        }

        const input = createSubmissionSchema.safeParse(
            await request.json().catch(() => null)
        );
        if (!input.success) {
            return fail(400, "VALIDATION_ERROR", "Tautan repositori atau ringkasan tidak valid.");
        }

        const { status, ...body } = await submitChallengeWork(id, user.id, input.data);
        return NextResponse.json(body, { status });
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Gagal mengirim karya.");
    }
}