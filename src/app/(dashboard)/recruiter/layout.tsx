import type { ReactNode } from "react";
import DashboardShell, { DashboardFrame } from "@/components/layout/DashboardShell";
import { recruiterPreviewEnabled } from "@/lib/recruiter-preview";

export default function RecruiterLayout({ children }: { children: ReactNode }) {
  if (recruiterPreviewEnabled) {
    return (
      <DashboardFrame userName="Nadia Kusuma" role="RECRUITER" showLogout={false}>
        <p className="border-b border-stone-200 bg-stone-50 px-4 py-2 text-xs text-stone-600 sm:px-8 lg:px-12">
          Data mock · lokal
        </p>
        {children}
      </DashboardFrame>
    );
  }

  return <DashboardShell allowedRole="RECRUITER">{children}</DashboardShell>;
}
