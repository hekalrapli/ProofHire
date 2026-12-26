import { Suspense } from "react";
import AssessmentWorkspace from "@/components/recruiter/AssessmentWorkspace";
import { recruiterPreviewEnabled } from "@/lib/recruiter-preview";

export default function RecruiterAssessmentPage() {
  return (
    <Suspense>
      <AssessmentWorkspace demo={recruiterPreviewEnabled} />
    </Suspense>
  );
}
