import ApplicationReview from "@/components/recruiter/ApplicationReview";
import { recruiterPreviewEnabled } from "@/lib/recruiter-preview";

export default async function ApplicationReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <ApplicationReview key={id} applicationId={id} demo={recruiterPreviewEnabled} />;
}
