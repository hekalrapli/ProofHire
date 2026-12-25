import { describe, expect, it } from "vitest";
import { getStageProgress, resolveStageTransition } from "@/lib/stage-progression";
import { evaluateStage, mapQualitativeFeedback } from "@/lib/scoring";

const scoresAt70 = [
    { criterionName: "Fungsionalitas", weight: 50, score: 3, minScore: 3 },
    { criterionName: "Struktur kode", weight: 50, score: 4, minScore: 4 },
];

describe("evaluateStage", () => {
    it.each([
        [69.9, "LOLOS"],
        [70.0, "LOLOS"],
        [70.1, "TIDAK_LOLOS"],
    ])("membandingkan skor 70.0 dengan threshold %s", (threshold, decision) => {
        const result = evaluateStage(scoresAt70, threshold);
        expect(result.finalScore).toBe(70);
        expect(result.decision).toBe(decision);
    });

    it("memberi alasan ketika hanya threshold yang gagal", () => {
        expect(evaluateStage(scoresAt70, 70.1).decisionReason).toBe(
            "Skor akhir di bawah threshold (70.0 < 70.1).",
        );
    });

    it("menggugurkan saat total memenuhi ambang dan satu kriteria di bawah minimum", () => {
        const result = evaluateStage([
            { criterionName: "Fungsionalitas", weight: 75, score: 5, minScore: 5 },
            { criterionName: "Pengujian", weight: 25, score: 3, minScore: 4 },
        ], 70);

        expect(result).toEqual({
            finalScore: 90,
            decision: "TIDAK_LOLOS",
            decisionReason: "Di bawah min. score: Pengujian (3 < 4).",
        });
    });

    it("mencatat kedua jenis kegagalan pada contoh skor 63.0 dari PDF", () => {
        const result = evaluateStage([
            { criterionName: "Fungsionalitas", weight: 35, score: 4, minScore: 3 },
            { criterionName: "Struktur kode", weight: 25, score: 3, minScore: 3 },
            { criterionName: "Desain API", weight: 20, score: 2, minScore: 3 },
            { criterionName: "Dokumentasi", weight: 20, score: 3, minScore: 2 },
        ], 70);

        expect(result).toEqual({
            finalScore: 63,
            decision: "TIDAK_LOLOS",
            decisionReason:
                "Skor akhir di bawah threshold (63.0 < 70.0). Di bawah min. score: Desain API (2 < 3).",
        });
    });

    it.each([
        [1, 0, 20],
        [5, 100, 100],
    ])("menerima nilai %s tepat pada minimum rubrik", (score, threshold, finalScore) => {
        expect(evaluateStage([
            { criterionName: "Kriteria", weight: 100, score, minScore: score },
        ], threshold)).toEqual({
            finalScore,
            decision: "LOLOS",
            decisionReason: "Memenuhi threshold dan min. score.",
        });
    });
});

describe("mapQualitativeFeedback", () => {
    it.each([
        [1, "Kurang"],
        [2, "Kurang"],
        [3, "Cukup"],
        [4, "Baik"],
        [5, "Sangat baik"],
    ])("memetakan nilai %s ke %s", (score, rating) => {
        const scores = [{ criterion: { name: "Desain API", weight: 100, minScore: 3 }, score }];
        expect(mapQualitativeFeedback(scores)).toEqual([{ dimension: "Desain API", rating }]);
    });

    it("mengembalikan daftar kosong sebelum ada nilai", () => {
        expect(mapQualitativeFeedback([])).toEqual([]);
    });
});

describe("resolveStageTransition", () => {
    it("maju satu tahap ketika skor tepat pada ambang dan semua minimum terpenuhi", () => {
        const { decision } = evaluateStage(scoresAt70, 70);
        expect(resolveStageTransition(decision, "tahap-1", "tahap-2")).toEqual({
            status: "BERJALAN",
            currentStageId: "tahap-2",
            actionType: "STAGE_ADVANCED",
        });
        expect(getStageProgress(null)).toBe("BELUM_KIRIM");
    });

    it("menerima kandidat yang lulus tahap terakhir", () => {
        expect(resolveStageTransition("LOLOS", "final", null)).toEqual({
            status: "DITERIMA",
            currentStageId: "final",
            actionType: "APPLICATION_ACCEPTED",
        });
    });

    it.each([{ nextStageId: "tahap-2" }, { nextStageId: null }])(
        "gugur di tahap yang dinilai ketika nextStageId = $nextStageId",
        ({ nextStageId }) => {
            expect(resolveStageTransition("TIDAK_LOLOS", "tahap-1", nextStageId)).toEqual({
                status: "GUGUR",
                currentStageId: "tahap-1",
                actionType: "APPLICATION_REJECTED",
            });
        },
    );
});

describe("getStageProgress", () => {
    it("menunggu penilaian ketika kiriman sudah ada", () => {
        expect(getStageProgress({ assessment: null })).toBe("MENUNGGU_PENILAIAN");
    });

    it("berstatus dinilai ketika assessment sudah ada", () => {
        expect(getStageProgress({ assessment: { id: "assessment-1" } })).toBe("DINILAI");
    });
});