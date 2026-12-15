import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/services/auth";

export async function POST(request: NextRequest) {
    try {
        const token = request.cookies.get("proofhire_token")?.value;
        const user = await getSessionUser(token);

        if (!user) {
            return NextResponse.json(
                { error: { code: "UNAUTHORIZED", message: "Sesi tidak valid." } },
                { status: 401 }
            );
        }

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
        return NextResponse.json(
            { error: { code: "INTERNAL_SERVER_ERROR", message: "Logout gagal." } },
            { status: 500 }
        );
    }
}