import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fail, requireUser } from "@/lib/api-auth";
import { getSubmissionSummary } from "@/services/submission-summaries";

const inputSchema = z.object({ regenerate: z.boolean().default(false) }).strict();

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    try {
        const auth = await requireUser(request, {
            role: "RECRUITER",
            forbiddenMessage: "Hanya recruiter yang bisa meminta ringkasan karya.",
        });
        if (!auth.ok) return auth.response;

        const { id } = await params;
        if (!z.uuid().safeParse(id).success) {
            return fail(404, "SUBMISSION_NOT_FOUND", "Karya tidak ditemukan.");
        }

        const input = inputSchema.safeParse(await request.json().catch(() => null));
        if (!input.success) return fail(400, "VALIDATION_ERROR", "Permintaan ringkasan tidak valid.");

        const result = await getSubmissionSummary(id, auth.user.id, input.data.regenerate);
        if (result.kind === "NOT_FOUND") return fail(404, "SUBMISSION_NOT_FOUND", "Karya tidak ditemukan.");
        if (result.kind === "FORBIDDEN") return fail(403, "FORBIDDEN", "Tantangan ini bukan milik Anda.");

        return NextResponse.json({ data: result.data });
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Gagal memuat ringkasan karya.");
    }
}