import { NextResponse, type NextRequest } from "next/server";
import { fail, requireUser } from "@/lib/api-auth";

export async function GET(request: NextRequest) {
    try {
        const auth = await requireUser(request);

        if (!auth.ok) return auth.response;

        const { user } = auth;

        return NextResponse.json({ data: { user } });
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Gagal memuat profil.");
    }
}