import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/services/auth";

export async function GET(request: NextRequest) {
    try {
        const token = request.cookies.get("proofhire_token")?.value;
        const user = await getSessionUser(token);

        if (!user) {
            return NextResponse.json(
                { error: { code: "UNAUTHORIZED", message: "Sesi tidak valid." } },
                { status: 401 }
            );
        }

        return NextResponse.json({ data: { user } });
    } catch {
        return NextResponse.json(
            { error: { code: "INTERNAL_SERVER_ERROR", message: "Gagal memuat profil." } },
            { status: 500 }
        );
    }
}