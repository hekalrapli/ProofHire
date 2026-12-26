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
        <DashboardFrame userName={user.name} role={user.role}>
          {children}
        </DashboardFrame>
      )}
    </RoleGuard>
  );
}

export function DashboardFrame({
  userName,
  role,
  showLogout = true,
  children,
}: {
  userName: string;
  role: Role;
  showLogout?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-white lg:flex-row">
      <Sidebar userName={userName} userRole={role} showLogout={showLogout} />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
