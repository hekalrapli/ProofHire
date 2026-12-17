import { z } from "zod";

export const createChallengeSchema = z.object({
    title: z.string().trim().min(1).max(200),
    targetRole: z.string().trim().min(1).max(150),
    description: z.string().trim().min(1),
    instructions: z.string().trim().min(1),
    criteria: z.array(z.object({
        name: z.string().trim().min(1).max(150),
        weight: z.number().int(),
    })).min(1),
});

export type CreateChallengeInput = z.infer<typeof createChallengeSchema>;

export const createSubmissionSchema = z.object({
    repositoryUrl: z.string().trim().pipe(z.url({ protocol: /^https?$/ })),
    summary: z.string().trim().min(1),
});

export type CreateSubmissionInput = z.infer<typeof createSubmissionSchema>;