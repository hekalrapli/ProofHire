import type { ReactNode } from "react";
import Sidebar from "@/components/layout/Sidebar";

export default function RecruiterLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-white lg:flex-row">
      <Sidebar userName="Nadia Kusuma" userRole="RECRUITER" />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
