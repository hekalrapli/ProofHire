import type { ReactNode } from "react";
import Sidebar from "@/components/layout/Sidebar";

export default function CandidateLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-white lg:flex-row">
      <Sidebar userName="Raka Pratama" userRole="CANDIDATE" />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
