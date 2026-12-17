import { NextResponse } from "next/server";
import { loginUser, SESSION_MAX_AGE } from "@/services/auth";
import { loginSchema } from "@/validators/auth";

function fail(status: number, code: string, message: string) {
    return NextResponse.json({ error: { code, message } }, { status });
}

export async function POST(request: Request) {
    const input = loginSchema.safeParse(await request.json().catch(() => null));
    if (!input.success) {
        return fail(400, "VALIDATION_ERROR", "Data login tidak valid.");
    }

    try {
        const result = await loginUser(input.data);
        if (!result) {
            return fail(401, "INVALID_CREDENTIALS", "Email atau password salah.");
        }

        const response = NextResponse.json({ data: { user: result.user } });
        response.cookies.set("proofhire_token", result.token, {
            httpOnly: true,
            sameSite: "lax",
            path: "/",
            maxAge: SESSION_MAX_AGE,
            secure: process.env.NODE_ENV === "production",
        });
        return response;
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Login gagal.");
    }
}