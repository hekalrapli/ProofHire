"use client";

import type { ReactNode } from "react";
import RoleGuard, { type Role } from "@/components/auth/RoleGuard";
import Sidebar from "@/components/layout/Sidebar";

interface DashboardShellProps {
  allowedRole: Role;
  children: ReactNode;
}

export default function DashboardShell({
  allowedRole,
  children,
}: DashboardShellProps) {
  return (
    <RoleGuard allowedRole={allowedRole}>
      {(user) => (
        <div className="flex min-h-dvh flex-col bg-white lg:flex-row">
          <Sidebar userName={user.name} userRole={user.role} />
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      )}
    </RoleGuard>
  );
}
