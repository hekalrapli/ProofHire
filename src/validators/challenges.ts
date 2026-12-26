import { z } from "zod";

const challengeSchema = z.object({
    title: z.string().trim().min(1).max(200),
    targetRole: z.string().trim().min(1).max(150),
    description: z.string().trim().min(1),
});

const criterionSchema = z.object({
    name: z.string().trim().min(1).max(150),
    weight: z.number().int(),
});

const stageSchema = z.object({
    title: z.string().trim().min(1).max(120),
    instructions: z.string().trim().min(1),
    passingThreshold: z.number().min(0).max(100).multipleOf(0.1),
    criteria: z.array(criterionSchema.extend({
        minScore: z.number().int().min(1).max(5),
    })).min(1),
});

export const createChallengeSchema = z.union([
    challengeSchema.extend({ stages: z.array(stageSchema).min(1) }),
    challengeSchema.extend({
        stages: z.never().optional(),
        instructions: stageSchema.shape.instructions,
        criteria: z.array(criterionSchema).min(1),
    }).transform(({ instructions, criteria, ...challenge }) => ({
        ...challenge,
        stages: [{
            title: "Tahap 1",
            instructions,
            passingThreshold: 70,
            criteria: criteria.map((criterion) => ({ ...criterion, minScore: 1 })),
        }],
    })),
]);

export type CreateChallengeInput = z.infer<typeof createChallengeSchema>;

export const createSubmissionSchema = z.object({
    repositoryUrl: z.string().trim().pipe(z.url({ protocol: /^https?$/ })),
    summary: z.string().trim().min(1),
    stageId: z.uuid().transform(id => id.toLowerCase()).optional(),
});

export type CreateSubmissionInput = z.infer<typeof createSubmissionSchema>;

export const updateChallengeSchema = challengeSchema.partial().extend({
    stages: z.array(stageSchema.extend({
        id: z.uuid().transform((id) => id.toLowerCase()).optional(),
    })).min(1).optional(),
}).strict().refine((input) => Object.keys(input).length > 0);

export type UpdateChallengeInput = z.infer<typeof updateChallengeSchema>;