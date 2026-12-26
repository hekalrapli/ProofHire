import type { ChallengePayload, RecruiterChallengeDetail } from "@/types/recruiter";
import { isRubricLocked, isStageOrderLocked } from "./recruiter-challenge";

export interface CriterionFields {
  key: string;
  id?: string;
  name: string;
  weight: string;
  minScore: string;
}

export interface StageFields {
  key: string;
  id?: string;
  title: string;
  instructions: string;
  passingThreshold: string;
  criteria: CriterionFields[];
  rubricLocked: boolean;
  orderLocked: boolean;
  hasSubmissions: boolean;
}

export interface ChallengeFields {
  title: string;
  targetRole: string;
  description: string;
  stages: StageFields[];
}

let newItemCount = 0;

function createKey() {
  newItemCount += 1;
  return `baru-${newItemCount}`;
}

export function createCriterion(): CriterionFields {
  return { key: createKey(), name: "", weight: "", minScore: "1" };
}

export function createStage(): StageFields {
  return {
    key: createKey(),
    title: "",
    instructions: "",
    passingThreshold: "70",
    criteria: [createCriterion()],
    rubricLocked: false,
    orderLocked: false,
    hasSubmissions: false,
  };
}

export function createChallengeFields(challenge?: RecruiterChallengeDetail): ChallengeFields {
  if (!challenge) return { title: "", targetRole: "", description: "", stages: [createStage()] };

  const { title, targetRole, description, stages } = challenge;
  const orderLocked = isStageOrderLocked(challenge);

  return {
    title,
    targetRole,
    description,
    stages: stages.map((stage) => ({
      key: stage.id,
      id: stage.id,
      title: stage.title,
      instructions: stage.instructions,
      passingThreshold: String(stage.passingThreshold),
      criteria: stage.criteria.map(({ id, name, weight, minScore }) => ({
        key: id,
        id,
        name,
        weight: String(weight),
        minScore: String(minScore),
      })),
      rubricLocked: isRubricLocked(stage),
      orderLocked,
      hasSubmissions: stage.submissions.length > 0,
    })),
  };
}

function isWholeNumber(value: string, min: number, max: number) {
  return /^\d+$/.test(value.trim()) && Number(value) >= min && Number(value) <= max;
}

export function isValidWeight(value: string) {
  return isWholeNumber(value, 1, 100);
}

export function isValidMinScore(value: string) {
  return isWholeNumber(value, 1, 5);
}

export function isValidThreshold(value: string) {
  return /^\d+(\.\d)?$/.test(value.trim()) && Number(value) <= 100;
}

export function getTotalWeight(criteria: CriterionFields[]) {
  return criteria.reduce((sum, { weight }) => sum + (Number(weight) || 0), 0);
}

export function hasFullWeight({ criteria }: StageFields) {
  return getTotalWeight(criteria) === 100;
}

export function canMoveStage(stages: StageFields[], index: number, offset: 1 | -1) {
  const neighbour = stages[index + offset];
  return neighbour !== undefined && !neighbour.orderLocked && !stages[index].orderLocked;
}

export function moveStage(stages: StageFields[], index: number, offset: 1 | -1) {
  if (!canMoveStage(stages, index, offset)) return stages;

  const moved = [...stages];
  [moved[index], moved[index + offset]] = [moved[index + offset], moved[index]];
  return moved;
}

// Kiriman kandidat menempel pada tahap, jadi tahap yang sudah menerima karya tidak boleh hilang.
export function canRemoveStage(stages: StageFields[], index: number) {
  const { orderLocked, hasSubmissions } = stages[index];
  return stages.length > 1 && !orderLocked && !hasSubmissions;
}

export function findChallengeError(
  { title, targetRole, description, stages }: ChallengeFields,
): { message: string; stageKey?: string } | null {
  if (!title.trim() || !targetRole.trim() || !description.trim()) {
    return { message: "Judul, posisi, dan deskripsi wajib diisi." };
  }

  for (const [index, stage] of stages.entries()) {
    const fail = (message: string) => ({ message: `Tahap ${index + 1}: ${message}`, stageKey: stage.key });

    if (!stage.title.trim() || !stage.instructions.trim()) {
      return fail("nama tahap dan instruksi tugas wajib diisi.");
    }
    if (!isValidThreshold(stage.passingThreshold)) {
      return fail("passing threshold harus angka 0 sampai 100, paling banyak satu desimal.");
    }
    if (stage.criteria.some(({ name, weight }) => !name.trim() || !isValidWeight(weight))) {
      return fail("setiap kriteria wajib punya nama dan bobot bilangan bulat 1 sampai 100.");
    }
    if (stage.criteria.some(({ minScore }) => !isValidMinScore(minScore))) {
      return fail("min. score harus bilangan bulat 1 sampai 5.");
    }
    if (!hasFullWeight(stage)) return fail("total bobot harus 100%.");
  }

  return null;
}

export function toChallengePayload(
  { title, targetRole, description, stages }: ChallengeFields,
): ChallengePayload {
  return {
    title: title.trim(),
    targetRole: targetRole.trim(),
    description: description.trim(),
    stages: stages.map((stage) => ({
      id: stage.id,
      title: stage.title.trim(),
      instructions: stage.instructions.trim(),
      passingThreshold: Number(stage.passingThreshold),
      criteria: stage.criteria.map(({ id, name, weight, minScore }) => ({
        id,
        name: name.trim(),
        weight: Number(weight),
        minScore: Number(minScore),
      })),
    })),
  };
}
