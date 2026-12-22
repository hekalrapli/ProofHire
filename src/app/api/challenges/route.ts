import { NextResponse, type NextRequest } from "next/server";
import { fail, requireUser } from "@/lib/api-auth";
import { createChallengeWithRubric, listChallenges } from "@/services/challenges";
import { createChallengeSchema } from "@/validators/challenges";

export async function POST(request: NextRequest) {
    try {
        const auth = await requireUser(request, {
            role: "RECRUITER",
            forbiddenMessage: "Hanya recruiter yang bisa membuat tantangan.",
        });

        if (!auth.ok) return auth.response;

        const { user } = auth;

        const input = createChallengeSchema.safeParse(await request.json().catch(() => null));
        if (!input.success) return fail(400, "VALIDATION_ERROR", "Data tantangan tidak valid.");

        const challenge = await createChallengeWithRubric(user.id, input.data);
        if (!challenge) {
            return fail(400, "INVALID_WEIGHT_TOTAL", "Bobot harus positif dan totalnya 100%.");
        }

        return NextResponse.json({ data: challenge }, { status: 201 });
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Gagal membuat tantangan.");
    }
}

export async function GET(request: NextRequest) {
    try {
        const auth = await requireUser(request);

        if (!auth.ok) return auth.response;

        const { user } = auth;

        const challenges = await listChallenges(user);
        return NextResponse.json({ data: challenges });
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Gagal memuat daftar tantangan.");
    }
}