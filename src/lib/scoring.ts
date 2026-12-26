import type { StageDecision } from "@prisma/client";

export interface WeightedScoreInput {
  weight: number;
  score: number;
}

/**
 * Menghitung skor berbobot skala 0-100 dengan pembulatan 1 angka desimal:
 * Round1(sum(weight_i * score_i / 5))
 */
export function calculateWeightedScore(items: WeightedScoreInput[]): number {
  const weightedTotal = items.reduce(
    (total, { weight, score }) => total + (weight * score) / 5,
    0
  );
  return Math.round(weightedTotal * 10) / 10;
}

interface StageScoreInput extends WeightedScoreInput {
  criterionName: string;
  minScore: number;
}

interface StageEvaluation {
  finalScore: number;
  decision: StageDecision;
  decisionReason: string;
}

export function evaluateStage(
    scores: StageScoreInput[],
    passingThreshold: number,
): StageEvaluation {
  const finalScore = calculateWeightedScore(scores);
  const reasons: string[] = [];

  if (finalScore < passingThreshold) {
    reasons.push(
        `Skor akhir di bawah threshold (${finalScore.toFixed(1)} < ${passingThreshold.toFixed(1)})`,
    );
  }

  const belowMinimum = scores
      .filter(({ score, minScore }) => score < minScore)
      .map(({ criterionName, score, minScore }) => `${criterionName} (${score} < ${minScore})`);

  if (belowMinimum.length > 0) {
    reasons.push(`Di bawah min. score: ${belowMinimum.join(", ")}`);
  }

  return {
    finalScore,
    decision: reasons.length ? "TIDAK_LOLOS" : "LOLOS",
    decisionReason: reasons.length
        ? `${reasons.join(". ")}.`
        : "Memenuhi threshold dan min. score.",
  };
}

const ratings = ["Kurang", "Kurang", "Cukup", "Baik", "Sangat baik"] as const;

export function mapQualitativeFeedback(
    scores: readonly { criterion: { name: string }; score: number }[],
) {
  return scores.map(({ criterion, score }) => {
    const rating = ratings[score - 1];
    if (!rating) throw new RangeError("Nilai rubrik harus antara 1 dan 5.");

    return { dimension: criterion.name, rating };
  });
}