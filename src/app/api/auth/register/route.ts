import { NextResponse } from "next/server";
import { registerUser, SESSION_MAX_AGE } from "@/services/auth";
import { registerSchema } from "@/validators/auth";

function fail(status: number, code: string, message: string) {
    return NextResponse.json({ error: { code, message } }, { status });
}

export async function POST(request: Request) {
    const input = registerSchema.safeParse(await request.json().catch(() => null));
    if (!input.success) return fail(400, "VALIDATION_ERROR", "Data registrasi tidak valid.");

    try {
        const result = await registerUser(input.data);
        if (!result) return fail(409, "EMAIL_ALREADY_EXISTS", "Email sudah terdaftar.");

        const response = NextResponse.json({ data: { user: result.user } }, { status: 201 });
        response.cookies.set("proofhire_token", result.token, {
            httpOnly: true,
            sameSite: "lax",
            path: "/",
            maxAge: SESSION_MAX_AGE,
            secure: process.env.NODE_ENV === "production",
        });
        return response;
    } catch {
        return fail(500, "INTERNAL_SERVER_ERROR", "Registrasi gagal.");
    }
}