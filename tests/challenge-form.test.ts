import { describe, expect, it } from "vitest";
import {
  canMoveStage,
  canRemoveStage,
  createChallengeFields,
  createStage,
  findChallengeError,
  hasFullWeight,
  moveStage,
  toChallengePayload,
  type ChallengeFields,
  type StageFields,
} from "@/lib/challenge-form";
import type { RecruiterChallengeDetail, RecruiterSubmission } from "@/types/recruiter";

function makeStage(title: string, change: Partial<StageFields> = {}): StageFields {
  return {
    ...createStage(),
    title,
    instructions: "Kirim repositori.",
    criteria: [
      { key: `${title}-1`, name: "Fungsionalitas", weight: "60", minScore: "3" },
      { key: `${title}-2`, name: "Dokumentasi", weight: "40", minScore: "2" },
    ],
    ...change,
  };
}

function makeFields(stages: StageFields[]): ChallengeFields {
  return { title: "REST API Antrean", targetRole: "Backend Engineer", description: "Bangun API.", stages };
}

function withCriterion(change: Partial<StageFields["criteria"][number]>) {
  const stage = makeStage("Teknis");
  return { ...stage, criteria: [{ ...stage.criteria[0], ...change }, stage.criteria[1]] };
}

const submission: RecruiterSubmission = {
  id: "kiriman-1",
  candidate: { id: "kandidat-1", name: "Raka", email: "raka@example.com" },
  repositoryUrl: "https://github.com/example/antrean",
  summary: "Versi pertama.",
  submittedAt: "2026-12-22T00:00:00Z",
  assessment: null,
};

const challenge: RecruiterChallengeDetail = {
  id: "tantangan-1",
  title: "REST API Antrean",
  targetRole: "Backend Engineer",
  description: "Bangun API.",
  stages: [1, 2].map((stageNumber) => ({
    id: `tahap-${stageNumber}`,
    stageNumber,
    title: `Tahap ${stageNumber}`,
    instructions: "Kirim repositori.",
    passingThreshold: 72.5,
    rubricLockedAt: null,
    criteria: [{ id: `kriteria-${stageNumber}`, name: "Fungsionalitas", weight: 100, minScore: 3 }],
    submissions: [],
  })),
};

function withSubmissionInFirstStage(change: Partial<RecruiterSubmission>): RecruiterChallengeDetail {
  const [first, ...rest] = challenge.stages;
  return { ...challenge, stages: [{ ...first, submissions: [{ ...submission, ...change }] }, ...rest] };
}

describe("findChallengeError", () => {
  it("menerima tantangan yang semua tahapnya lengkap", () => {
    expect(findChallengeError(makeFields([makeStage("Penyaringan"), makeStage("Teknis")]))).toBeNull();
  });

  it("memeriksa total bobot 100% di setiap tahap, bukan gabungan semua tahap", () => {
    const heavy = withCriterion({ weight: "80" });
    const light = withCriterion({ weight: "40" });

    expect(hasFullWeight(heavy)).toBe(false);
    expect(findChallengeError(makeFields([makeStage("Penyaringan"), heavy, light]))).toEqual({
      message: "Tahap 2: total bobot harus 100%.",
      stageKey: heavy.key,
    });
  });

  it.each([
    [{ minScore: "0" }, "min. score"],
    [{ minScore: "6" }, "min. score"],
    [{ minScore: "2.5" }, "min. score"],
    [{ weight: "0" }, "bobot bilangan bulat"],
    [{ weight: "59.5" }, "bobot bilangan bulat"],
    [{ name: "  " }, "wajib punya nama"],
  ])("menolak kriteria %o", (change, message) => {
    expect(findChallengeError(makeFields([withCriterion(change)]))?.message).toContain(message);
  });

  it.each(["", "-1", "100.1", "70.25"])("menolak passing threshold '%s'", (passingThreshold) => {
    expect(findChallengeError(makeFields([makeStage("Teknis", { passingThreshold })]))?.message)
      .toContain("passing threshold");
  });

  it.each(["0", "72.5", "100"])("menerima passing threshold '%s'", (passingThreshold) => {
    expect(findChallengeError(makeFields([makeStage("Teknis", { passingThreshold })]))).toBeNull();
  });
});

describe("urutan tahap", () => {
  const stages = [makeStage("Penyaringan"), makeStage("Teknis"), makeStage("Final")];

  it("menukar tahap dengan tetangganya tanpa mengubah array lama", () => {
    expect(moveStage(stages, 2, -1).map(({ title }) => title)).toEqual(["Penyaringan", "Final", "Teknis"]);
    expect(stages.map(({ title }) => title)).toEqual(["Penyaringan", "Teknis", "Final"]);
  });

  it("tidak memindahkan tahap melewati ujung daftar", () => {
    expect(canMoveStage(stages, 0, -1)).toBe(false);
    expect(canMoveStage(stages, 2, 1)).toBe(false);
  });

  it("menonaktifkan pindah dan hapus saat urutan terkunci", () => {
    const locked = stages.map((stage) => ({ ...stage, orderLocked: true }));

    expect(moveStage(locked, 1, 1)).toBe(locked);
    expect(canRemoveStage(locked, 2)).toBe(false);
  });

  it("menyisakan minimal satu tahap dan menjaga tahap yang sudah menerima karya", () => {
    expect(canRemoveStage(stages, 1)).toBe(true);
    expect(canRemoveStage([stages[0]], 0)).toBe(false);
    expect(canRemoveStage([{ ...stages[0], hasSubmissions: true }, stages[1]], 0)).toBe(false);
  });
});

describe("createChallengeFields", () => {
  it("mengunci rubrik hanya pada tahap yang sudah dinilai", () => {
    const { stages } = createChallengeFields(withSubmissionInFirstStage({
      assessment: { id: "penilaian-1", finalScore: 60, decision: "TIDAK_LOLOS", scores: [] },
    }));

    expect(stages.map(({ rubricLocked }) => rubricLocked)).toEqual([true, false]);
    expect(stages.map(({ orderLocked }) => orderLocked)).toEqual([false, false]);
  });

  it("mengunci urutan semua tahap setelah ada kandidat yang lolos", () => {
    const { stages } = createChallengeFields(withSubmissionInFirstStage({
      assessment: { id: "penilaian-1", finalScore: 80, decision: "LOLOS", scores: [] },
    }));

    expect(stages.map(({ orderLocked }) => orderLocked)).toEqual([true, true]);
  });
});

describe("toChallengePayload", () => {
  it("mempertahankan id lama, urutan baru, dan tidak mengirim id untuk tahap baru", () => {
    const fields = createChallengeFields(challenge);
    const stages = [...moveStage(fields.stages, 0, 1), makeStage("  Final  ")];
    const payload = JSON.parse(JSON.stringify(toChallengePayload({ ...fields, stages })));

    expect(payload.stages.map(({ id }: { id?: string }) => id)).toEqual(["tahap-2", "tahap-1", undefined]);
    expect(payload.stages[0]).toEqual({
      id: "tahap-2",
      title: "Tahap 2",
      instructions: "Kirim repositori.",
      passingThreshold: 72.5,
      criteria: [{ id: "kriteria-2", name: "Fungsionalitas", weight: 100, minScore: 3 }],
    });
    expect(payload.stages[2]).toMatchObject({
      title: "Final",
      criteria: [{ name: "Fungsionalitas", weight: 60, minScore: 3 }, { weight: 40, minScore: 2 }],
    });
  });
});
