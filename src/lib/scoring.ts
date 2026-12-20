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
