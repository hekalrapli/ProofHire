import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/services/auth";
import { createChallengeWithRubric, listChallenges } from "@/services/challenges";
import { createChallengeSchema } from "@/validators/challenges";


function fail(status: number, code: string, message: string) {
    return NextResponse.json({ error: { code, message } }, { status });
}

export async function POST(request: NextRequest) {
    try {
        const user = await getSessionUser(request.cookies.get("proofhire_token")?.value);
        if (!user) return fail(401, "UNAUTHORIZED", "Sesi tidak valid.");
        if (user.role !== "RECRUITER") {
            return fail(403, "FORBIDDEN", "Hanya recruiter yang bisa membuat tantangan.");
        }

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
        const user = await getSessionUser(
            request.cookies.get("proofhire_token")?.value
        );
        if (!user) return fail(401, "UNAUTHORIZED", "Sesi tidak valid.");

        const challenges = await listChallenges(user);
        return NextResponse.json({ data: challenges });
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Gagal memuat daftar tantangan.");
    }
}