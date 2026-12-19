"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import ProofHireMark from "@/components/layout/ProofHireMark";

export type Role = "CANDIDATE" | "RECRUITER";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

interface RoleGuardProps {
  allowedRole?: Role;
  children?: ReactNode | ((user: SessionUser) => ReactNode);
}

const roleHomeRoute: Record<Role, string> = {
  RECRUITER: "/recruiter/challenges",
  CANDIDATE: "/candidate/challenges",
};

function parseSessionUser(value: unknown): SessionUser | null {
  if (!value || typeof value !== "object") return null;

  const user = value as Record<string, unknown>;
  if (
    typeof user.id !== "string" ||
    typeof user.name !== "string" ||
    typeof user.email !== "string" ||
    (user.role !== "RECRUITER" && user.role !== "CANDIDATE")
  ) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export default function RoleGuard(props: RoleGuardProps) {
  return <SessionCheck key={props.allowedRole} {...props} />;
}

function SessionCheck({ allowedRole, children }: RoleGuardProps) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function checkAuth() {
      try {
        const res = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (!isMounted) return;

        const result = res.ok ? await res.json() : null;
        if (!isMounted) return;

        const sessionUser = parseSessionUser(result?.data?.user);

        if (!sessionUser) {
          router.replace("/login");
          return;
        }

        if (sessionUser.role !== allowedRole) {
          router.replace(roleHomeRoute[sessionUser.role]);
          return;
        }

        setUser(sessionUser);
      } catch {
        if (isMounted) {
          router.replace("/login");
        }
      }
    }

    checkAuth();

    return () => {
      isMounted = false;
    };
  }, [allowedRole, router]);

  if (!user) {
    return <SessionLoading />;
  }

  return <>{typeof children === "function" ? children(user) : children}</>;
}

function SessionLoading() {
  return (
    <div className="flex min-h-dvh flex-1 items-center justify-center px-6 py-16">
      <div className="flex max-w-md flex-col items-center text-center">
        <ProofHireMark className="mb-4 size-10 text-sm motion-safe:animate-pulse" />
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          ProofHire
        </h1>
        <p className="mt-2 text-sm text-zinc-600">Platform seleksi berbasis karya.</p>
        <p role="status" className="mt-4 text-xs text-zinc-500">
          Memeriksa sesi...
        </p>
      </div>
    </div>
  );
}
