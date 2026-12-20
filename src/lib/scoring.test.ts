import { describe, expect, it } from "vitest";
import { calculateWeightedScore } from "@/lib/scoring";

describe("calculateWeightedScore", () => {
  it("menghitung skor berbobot sesuai contoh PRD/Figma (87.0)", () => {
    const score = calculateWeightedScore([
      { weight: 35, score: 5 },
      { weight: 25, score: 4 },
      { weight: 20, score: 4 },
      { weight: 20, score: 4 },
    ]);

    expect(score).toBe(87.0);
  });

  it("menghitung batas minimum (20.0) dan maksimum (100.0)", () => {
    expect(
      calculateWeightedScore([
        { weight: 50, score: 1 },
        { weight: 50, score: 1 },
      ])
    ).toBe(20.0);

    expect(
      calculateWeightedScore([
        { weight: 60, score: 5 },
        { weight: 40, score: 5 },
      ])
    ).toBe(100.0);
  });

  it("membulatkan hasil ke 1 angka desimal secara konsisten", () => {
    const score = calculateWeightedScore([
      { weight: 33, score: 4 },
      { weight: 33, score: 3 },
      { weight: 34, score: 5 },
    ]);

    // 26.4 + 19.8 + 34.0 = 80.2
    expect(score).toBe(80.2);
  });
});
