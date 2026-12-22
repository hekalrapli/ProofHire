import { NextResponse, type NextRequest } from "next/server";
import { fail, requireUser } from "@/lib/api-auth";

export async function POST(request: NextRequest) {
    try {
        const auth = await requireUser(request);

        if (!auth.ok) return auth.response;

        const response = NextResponse.json({ data: { success: true } });
        response.cookies.set("proofhire_token", "", {
            path: "/",
            maxAge: 0,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
        });

        return response;
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Logout gagal.");
    }
}