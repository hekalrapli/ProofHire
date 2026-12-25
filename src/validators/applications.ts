import { z } from "zod";

export const reactivateApplicationSchema = z.object({
    reason: z.string().trim().min(1),
});