import { Prisma, type Role } from "@prisma/client";
import { hash } from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { evaluateStage } from "../src/lib/scoring";
import { resolveStageTransition } from "../src/lib/stage-progression";
import { saveAssessment } from "../src/repositories/assessments";

const challengeId = "53e10a2f-7b66-4aea-b0aa-7d26427350fa";
const repositoryUrl = "https://github.com/hekalrapli/ProofHire";

const candidates = [
    {
        name: "Raka", email: "raka.tes@example.com",
        steps: [[4, 3], null], expectedStatus: "BERJALAN", expectedStage: 2,
    },
    {
        name: "Dimas", email: "dimas.tes@example.com",
        steps: [[4, 4], [5, 2]], expectedStatus: "GUGUR", expectedStage: 2,
    },
    {
        name: "Siti", email: "siti.tes@example.com",
        steps: [[4, 4], [4, 4], [4, 4]], expectedStatus: "DITERIMA", expectedStage: 3,
    },
] as const;

const stages = [
    { title: "Penyaringan", instructions: "Jelaskan masalah dan rancangan API.", passingThreshold: 70 },
    { title: "Teknis", instructions: "Implementasikan API dan sertakan unit test.", passingThreshold: 70 },
    { title: "Final", instructions: "Dokumentasikan trade-off dan cara menjalankan aplikasi.", passingThreshold: 75 },
];

async function ensureUser(
    tx: Prisma.TransactionClient,
    name: string,
    email: string,
    role: Role,
    passwordHash: string,
) {
    const user = await tx.user.upsert({
        where: { email },
        create: { name, email, role, passwordHash },
        update: {},
        select: { id: true, role: true },
    });
    if (user.role !== role) throw new Error("Role akun demo tidak sesuai: " + email);
    return user;
}

async function seedDemo() {
    const passwordHash = await hash(process.env.PROOFHIRE_DEMO_PASSWORD ?? "password123", 10);

    await prisma.$transaction(async (tx) => {
        const recruiter = await ensureUser(
            tx, "Recruiter Demo", "recruiter.tes@example.com", "RECRUITER", passwordHash,
        );

        const challenge = await tx.challenge.upsert({
            where: { id: challengeId },
            update: {},
            create: {
                id: challengeId,
                recruiterId: recruiter.id,
                title: "Demo Milestone 2 — API Seleksi Karya",
                targetRole: "Backend Engineer",
                description: "Tantangan fiktif untuk mendemonstrasikan seleksi tiga tahap.",
                stages: {
                    create: stages.map((stage, index) => ({
                        ...stage,
                        stageNumber: index + 1,
                        criteria: {
                            create: [
                                { name: "Fungsionalitas", weight: 50, minScore: 3, orderIndex: 0 },
                                { name: "Kualitas kode", weight: 50, minScore: 3, orderIndex: 1 },
                            ],
                        },
                    })),
                },
            },
            include: {
                stages: {
                    orderBy: { stageNumber: "asc" },
                    include: { criteria: { orderBy: { orderIndex: "asc" } } },
                },
            },
        });

        const firstStage = challenge.stages[0];
        if (challenge.recruiterId !== recruiter.id || !firstStage) {
            throw new Error("Tantangan demo tidak punya pemilik atau tahap awal yang sesuai.");
        }

        for (const candidate of candidates) {
            const user = await ensureUser(tx, candidate.name, candidate.email, "CANDIDATE", passwordHash);
            const key = { candidateId: user.id, challengeId };
            const existing = await tx.application.findUnique({
                where: { candidateId_challengeId: key },
                select: { id: true },
            });
            if (existing) continue;

            let application = await tx.application.create({
                data: { ...key, status: "BERJALAN", currentStageId: firstStage.id },
                select: { id: true, status: true, currentStageId: true },
            });

            for (const [index, ratings] of candidate.steps.entries()) {
                const stage = challenge.stages[index];
                if (!stage || stage.id !== application.currentStageId || application.status !== "BERJALAN") {
                    throw new Error("Tahap aktif fixture tidak sesuai: " + candidate.name);
                }

                const submittedAt = new Date();
                const summary = "Karya demo " + candidate.name + " untuk tahap " + stage.title + ".";
                const submission = await tx.submission.create({
                    data: { applicationId: application.id, stageId: stage.id, repositoryUrl, summary, submittedAt },
                });

                await tx.applicationAuditLog.create({
                    data: {
                        applicationId: application.id,
                        stageId: stage.id,
                        actorType: "SYSTEM",
                        actionType: "SUBMISSION_CREATED",
                        fromStatus: "BELUM_KIRIM",
                        toStatus: "MENUNGGU_PENILAIAN",
                        reason: "Karya demo dikirim.",
                        createdAt: submittedAt,
                    },
                });

                if (!ratings) break;
                if (ratings.length !== stage.criteria.length) {
                    throw new Error("Rubrik fixture tidak sesuai: " + stage.title);
                }

                const scores = stage.criteria.map((criterion, position) => ({
                    criterionId: criterion.id,
                    criterionName: criterion.name,
                    weight: criterion.weight,
                    minScore: criterion.minScore,
                    score: ratings[position],
                }));
                const evaluation = evaluateStage(scores, Number(stage.passingThreshold));
                const transition = resolveStageTransition(
                    evaluation.decision, stage.id, challenge.stages[index + 1]?.id ?? null,
                );
                ({ application } = await saveAssessment(tx, {
                    submissionId: submission.id,
                    recruiterId: recruiter.id,
                    applicationId: application.id,
                    stageId: stage.id,
                    hasAssessment: false,
                    scores,
                    transition,
                    ...evaluation,
                }));
            }

            const expectedStage = challenge.stages[candidate.expectedStage - 1];
            if (application.status !== candidate.expectedStatus || application.currentStageId !== expectedStage?.id) {
                throw new Error("Hasil akhir fixture tidak sesuai: " + candidate.name);
            }
        }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 20_000 });
}

seedDemo()
    .then(() => console.log("Seed demo selesai. Challenge: " + challengeId))
    .catch((error: unknown) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());