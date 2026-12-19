import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function createUser(data: Prisma.UserCreateInput) {
    try {
        return await prisma.user.create({
            data,
            select: { id: true, name: true, email: true, role: true },
        });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            return null;
        }
        throw error;
    }
}

export function findUserByEmail(email: string) {
    return prisma.user.findUnique({
        where: { email },
        select: { id: true, name: true, email: true, role: true, passwordHash: true },
    });
}

export function findUserById(id: string) {
    return prisma.user.findUnique({
        where: { id },
        select: { id: true, name: true, email: true, role: true },
    });
}