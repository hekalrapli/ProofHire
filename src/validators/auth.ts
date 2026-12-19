import { truncates } from "bcryptjs";
import { z } from "zod";

export const registerSchema = z.object({
    name: z.string().trim().min(1).max(120),
    email: z.string().trim().toLowerCase().pipe(z.email().max(255)),
    password: z.string().min(8).refine((value) => !truncates(value)),
    role: z.enum(["RECRUITER", "CANDIDATE"]),
});

export const loginSchema = registerSchema.pick({
    email: true,
    password: true,
});