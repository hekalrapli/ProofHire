import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fail, requireUser } from "@/lib/api-auth";
import { assessSubmission } from "@/services/assessments";
import { assessSubmissionSchema } from "@/validators/assessments";

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const auth = await requireUser(request, {
            role: "RECRUITER",
            forbiddenMessage: "Hanya Recruiter yang bisa menilai karya.",
        });

        if (!auth.ok) return auth.response;

        const { user } = auth;

        const { id } = await params;
        if (!z.uuid().safeParse(id).success) {
            return fail(404, "SUBMISSION_NOT_FOUND", "Karya tidak ditemukan.");
        }

        const input = assessSubmissionSchema.safeParse(await request.json().catch(() => null));
        if (!input.success) {
            return fail(400, "VALIDATION_ERROR", "Nilai harus berupa bilangan bulat dari 1 sampai 5.");
        }

        const { status, ...body } = await assessSubmission(id, user.id, input.data);
        return NextResponse.json(body, { status });
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Gagal menyimpan penilaian.");
    }
}