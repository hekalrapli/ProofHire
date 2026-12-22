import type { ReactNode } from "react";
import DashboardShell, { DashboardFrame } from "@/components/layout/DashboardShell";
import { candidatePreviewEnabled } from "@/lib/candidate-preview";

export default function CandidateChallengesLayout({ children }: { children: ReactNode }) {
  if (candidatePreviewEnabled) {
    return (
      <DashboardFrame userName="Raka Pratama" role="CANDIDATE" showLogout={false}>
        {children}
      </DashboardFrame>
    );
  }

  return <DashboardShell allowedRole="CANDIDATE">{children}</DashboardShell>;
}
