import { NextResponse, type NextRequest } from "next/server";
import type { Role } from "@prisma/client";
import { getSessionUser } from "@/services/auth";

type RoleRequirement = {
    role: Role;
    forbiddenMessage: string;
};

export function fail(status: number, code: string, message: string) {
    return NextResponse.json(
        { error: { code, message } },
        { status }
    );
}

export async function requireUser(
    request: NextRequest,
    requirement?: RoleRequirement
) {
    const token = request.cookies.get("proofhire_token")?.value;
    const user = await getSessionUser(token);

    if (!user) {
        return {
            ok: false,
            response: fail(401, "UNAUTHORIZED", "Sesi tidak valid."),
        } as const;
    }

    if (requirement && user.role !== requirement.role) {
        return {
            ok: false,
            response: fail(403, "FORBIDDEN", requirement.forbiddenMessage),
        } as const;
    }

    return { ok: true, user } as const;
}