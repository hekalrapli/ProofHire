import type { ReactNode } from "react";
import DashboardShell from "@/components/layout/DashboardShell";

export default function CandidateLayout({ children }: { children: ReactNode }) {
  return <DashboardShell allowedRole="CANDIDATE">{children}</DashboardShell>;
}
