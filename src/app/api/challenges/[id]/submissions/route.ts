import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fail, requireUser } from "@/lib/api-auth";
import { submitChallengeWork } from "@/services/challenges";
import { createSubmissionSchema } from "@/validators/challenges";

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const auth = await requireUser(request, {
            role: "CANDIDATE",
            forbiddenMessage: "Hanya Kandidat yang bisa mengirim karya.",
        });

        if (!auth.ok) return auth.response;

        const { user } = auth;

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