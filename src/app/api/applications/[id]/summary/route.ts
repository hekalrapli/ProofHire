import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fail, requireUser } from "@/lib/api-auth";
import { getApplicationSummary } from "@/services/applications";

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    try {
        const auth = await requireUser(request, {
            role: "RECRUITER",
            forbiddenMessage: "Hanya recruiter yang bisa melihat ringkasan penilaian.",
        });
        if (!auth.ok) return auth.response;

        const { id } = await params;
        if (!z.uuid().safeParse(id).success) {
            return fail(404, "APPLICATION_NOT_FOUND", "Lamaran tidak ditemukan.");
        }

        const result = await getApplicationSummary(id, auth.user.id);

        if (result.status === 403) {
            return fail(403, "FORBIDDEN", "Tantangan ini bukan milik Anda.");
        }
        if (result.status === 404) {
            return fail(404, "APPLICATION_NOT_FOUND", "Lamaran tidak ditemukan.");
        }

        return NextResponse.json({ data: result.data });
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Gagal memuat ringkasan penilaian.");
    }
}