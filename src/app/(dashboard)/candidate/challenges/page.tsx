import { notFound } from "next/navigation";
import ChallengeWorkspace from "@/components/candidate/ChallengeWorkspace";

export default async function CandidateChallengesPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  const { id } = await searchParams;
  if (Array.isArray(id) || id === "") notFound();
  return <ChallengeWorkspace requestedId={id} />;
}
