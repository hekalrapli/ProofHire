import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fail, requireUser } from "@/lib/api-auth";
import { reactivateApplication } from "@/services/applications";
import { reactivateApplicationSchema } from "@/validators/applications";

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    try {
        const auth = await requireUser(request, {
            role: "RECRUITER",
            forbiddenMessage: "Hanya recruiter yang bisa mengaktifkan kembali lamaran.",
        });
        if (!auth.ok) return auth.response;

        const { id } = await params;
        if (!z.uuid().safeParse(id).success) {
            return fail(404, "APPLICATION_NOT_FOUND", "Lamaran tidak ditemukan.");
        }

        const input = reactivateApplicationSchema.safeParse(
            await request.json().catch(() => null),
        );
        if (!input.success) {
            return fail(400, "VALIDATION_ERROR", "Alasan reaktivasi wajib diisi.");
        }

        const { status, ...body } = await reactivateApplication(id, auth.user.id, input.data.reason);
        return NextResponse.json(body, { status });
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Gagal mengaktifkan kembali lamaran.");
    }
}