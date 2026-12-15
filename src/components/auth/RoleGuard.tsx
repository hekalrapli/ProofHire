"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import ProofHireMark from "@/components/layout/ProofHireMark";

type Role = "CANDIDATE" | "RECRUITER";

interface RoleGuardProps {
  allowedRole?: Role;
  children?: ReactNode;
}

const roleHomeRoute: Record<Role, string> = {
  RECRUITER: "/recruiter/challenges",
  CANDIDATE: "/candidate/challenges",
};

export default function RoleGuard(props: RoleGuardProps) {
  return <SessionCheck key={props.allowedRole} {...props} />;
}

function SessionCheck({ allowedRole, children }: RoleGuardProps) {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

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

        const userRole: unknown = result?.data?.user?.role;

        if (userRole !== "RECRUITER" && userRole !== "CANDIDATE") {
          router.replace("/login");
          return;
        }

        if (userRole !== allowedRole) {
          router.replace(roleHomeRoute[userRole]);
          return;
        }

        setIsAuthorized(true);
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

  if (!isAuthorized) {
    return <SessionLoading />;
  }

  return <>{children}</>;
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
