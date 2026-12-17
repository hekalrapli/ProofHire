import type { ReactNode } from "react";
import DashboardShell from "@/components/layout/DashboardShell";

export default function RecruiterLayout({ children }: { children: ReactNode }) {
  return <DashboardShell allowedRole="RECRUITER">{children}</DashboardShell>;
}
