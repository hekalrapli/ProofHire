import type { CreateChallengePayload, CreatedChallenge } from "@/types/recruiter";

export async function createChallenge(
  payload: CreateChallengePayload,
): Promise<CreatedChallenge> {
  await new Promise((resolve) => setTimeout(resolve, 700));

  const totalWeight = payload.criteria.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight !== 100) {
    throw new Error("Total bobot harus tepat 100% agar tantangan dapat disimpan.");
  }

  const now = Date.now();

  return {
    id: `chl_${now}`,
    title: payload.title,
    targetRole: payload.targetRole,
    description: payload.description,
    stage: {
      id: `stg_${now}`,
      stageNumber: 1,
      title: "Tahap 1",
      instructions: payload.instructions,
      criteria: payload.criteria.map((item, index) => ({
        ...item,
        id: `crt_${now}_${index}`,
        orderIndex: index,
      })),
    },
    createdAt: new Date(now).toISOString(),
  };
}
