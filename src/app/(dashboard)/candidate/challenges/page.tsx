import { notFound } from "next/navigation";
import ChallengeWorkspace from "@/components/candidate/ChallengeWorkspace";
import { MOCK_CHALLENGES } from "@/lib/mock/candidate-challenges";
import type { CandidateChallengeItem } from "@/types/candidate";
import RoleGuard from "@/components/auth/RoleGuard";

export default async function CandidateChallengesPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  const { id } = await searchParams;
  if (Array.isArray(id)) notFound();

  const challenges = Object.values(MOCK_CHALLENGES).map(
    ({ id, title, targetRole, createdAt, application, submission }): CandidateChallengeItem => ({
      id,
      title,
      targetRole,
      createdAt,
      applicationStatus: submission ? "SUBMITTED" : application ? "APPLIED" : "NOT_APPLIED",
    }),
  );
  const selectedId = id ?? challenges[0]?.id;
  const challenge =
    selectedId && Object.hasOwn(MOCK_CHALLENGES, selectedId)
      ? MOCK_CHALLENGES[selectedId]
      : null;

  if (id !== undefined && !challenge) notFound();

  return (
    // <RoleGuard allowedRole="CANDIDATE">
        <ChallengeWorkspace
        challenges={challenges}
        challenge={challenge}
        isListPage={id === undefined}
        />
    // </RoleGuard>
  );
}
