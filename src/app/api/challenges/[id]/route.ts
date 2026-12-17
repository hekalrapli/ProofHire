import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/services/auth";
import { getChallengeDetail } from "@/services/challenges";

function fail(status: number, code: string, message: string) {
    return NextResponse.json({ error: { code, message } }, { status });
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getSessionUser(request.cookies.get("proofhire_token")?.value);
        if (!user) return fail(401, "UNAUTHORIZED", "Sesi tidak valid.");

        const { id } = await params;
        if (!z.uuid().safeParse(id).success) {
            return fail(404, "CHALLENGE_NOT_FOUND", "Tantangan tidak ditemukan.");
        }

        const result = await getChallengeDetail(id, user);
        if (result.status === 200) return NextResponse.json({ data: result.data });
        if (result.status === 403) {
            return fail(403, "FORBIDDEN", "Tantangan ini bukan milik Anda.");
        }

        return fail(404, "CHALLENGE_NOT_FOUND", "Tantangan tidak ditemukan.");
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Gagal memuat detail tantangan.");
    }
}