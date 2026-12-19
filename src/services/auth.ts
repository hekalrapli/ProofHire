import type { User } from "@prisma/client";
import { compare, hash } from "bcryptjs";
import { JsonWebTokenError, sign, verify } from "jsonwebtoken";
import { z } from "zod";
import { createUser, findUserById, findUserByEmail } from "@/repositories/users";
import type { loginSchema, registerSchema } from "@/validators/auth";

export const SESSION_MAX_AGE = 86_400;

function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) throw new Error("Invalid JWT_SECRET");
    return secret;
}

function createToken(user: Pick<User, "id" | "role">, secret: string) {
    return sign({ sub: user.id, role: user.role }, secret, {
        expiresIn: SESSION_MAX_AGE,
    });
}

export async function registerUser({ password, ...data }: z.infer<typeof registerSchema>) {
    const secret = getJwtSecret();
    const passwordHash = await hash(password, 10);
    const user = await createUser({ ...data, passwordHash });
    if (!user) return null;

    return { user, token: createToken(user, secret) };
}

export async function loginUser({ email, password }: z.infer<typeof loginSchema>) {
    const record = await findUserByEmail(email);
    if (!record) return null;

    const { passwordHash, ...user } = record;
    if (!(await compare(password, passwordHash))) return null;

    return { user, token: createToken(user, getJwtSecret()) };
}

const sessionSchema = z.object({ sub: z.uuid(), exp: z.number() });

export async function getSessionUser(token?: string) {
    if (!token) return null;

    const secret = getJwtSecret();

    try {
        const session = sessionSchema.safeParse(
            verify(token, secret, { algorithms: ["HS256"] })
        );
        if (!session.success) return null;

        return findUserById(session.data.sub);
    } catch (error) {
        if (error instanceof JsonWebTokenError) return null;
        throw error;
    }
}