import { z } from "zod";

export const assessSubmissionSchema = z.object({
    scores: z.array(
        z.object({
            criterionId: z.uuid().transform((id) => id.toLowerCase()),
            score: z.number().int().min(1).max(5),
        })
    ).min(1),
});

export type AssessSubmissionInput = z.infer<typeof assessSubmissionSchema>;