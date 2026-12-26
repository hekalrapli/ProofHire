import type { SubmissionAiSummary } from "@prisma/client";
import { generateSubmissionSummary, summaryContent } from "@/lib/gemini-summary";
import { prisma } from "@/lib/prisma";

function available(row: SubmissionAiSummary, cached: boolean) {
    return {
        status: "AVAILABLE" as const,
        cached,
        summary: { ...summaryContent.parse(row), generatedAt: row.generatedAt.toISOString() },
    };
}

export async function getSubmissionSummary(submissionId: string, recruiterId: string, regenerate: boolean) {
    const submission = await prisma.submission.findUnique({
        where: { id: submissionId },
        select: {
            repositoryUrl: true,
            summary: true,
            aiSummary: true,
            application: { select: { challenge: { select: { recruiterId: true } } } },
        },
    });

    if (!submission) return { kind: "NOT_FOUND" } as const;
    if (submission.application.challenge.recruiterId !== recruiterId) return { kind: "FORBIDDEN" } as const;
    if (submission.aiSummary && !regenerate) {
        return { kind: "OK", data: available(submission.aiSummary, true) } as const;
    }

    const { repositoryUrl, summary } = submission;
    const generated = await generateSubmissionSummary(repositoryUrl, summary);
    if (!generated) {
        return {
            kind: "OK",
            data: {
                status: "UNAVAILABLE",
                cached: false,
                message: "AI summary tidak tersedia.",
                rawSubmission: { repositoryUrl, summary },
            },
        } as const;
    }

    const where = { submissionId };
    if (regenerate) {
        const row = await prisma.submissionAiSummary.upsert({
            where,
            create: { submissionId, ...generated },
            update: generated,
        });
        return { kind: "OK", data: available(row, false) } as const;
    }

    const inserted = await prisma.submissionAiSummary.createMany({
        data: [{ submissionId, ...generated }],
        skipDuplicates: true,
    });
    const row = await prisma.submissionAiSummary.findUniqueOrThrow({ where });
    return { kind: "OK", data: available(row, inserted.count === 0) } as const;
}