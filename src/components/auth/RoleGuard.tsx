"use client";

import { useEffect, useState, ReactNode } from "react";
import { useRouter } from "next/navigation";

type Role = "CANDIDATE" | "RECRUITER";

interface RoleGuardProps {
    allowedRole: Role;
    children : ReactNode;
}

export default function RoleGuard({ allowedRole, children} : RoleGuardProps) {
    const router = useRouter();
    const [isAuhthorized, setIsAuthorized] = useState(false);

    useEffect(() => {
        let isMounted = true;

        async function checkAuth() {
            try {
                const res = await fetch("api/auth/me", {
                    method: "GET",
                    credentials: "include",
                });

                if (!res.ok) {
                    router.replace("/login");
                    return;
                }

                const result = await res.json();
                const userRole: Role | undefined = result?.data?.user?.role;

                if (!userRole) {
                    router.replace("/login");
                    return;
                }

                if (userRole !== allowedRole) {
                    const target = userRole === "RECRUITER" ? "/recruiter/challenges" : "/candidate/challenges";
                    router.replace(target);
                    return;
                }

                if (isMounted) {
                    setIsAuthorized(true);
                }
            } catch {
                router.replace("/login");
            }
        }

        checkAuth();

        return () => {
            isMounted = false;
            };
        }, [allowedRole, router]);

        if (!isAuhthorized) {
            return (
            <div className="flex min-h-screen items-center justify-center bg-neutral-50">
                <div className="flex flex-col items-center gap-3">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900" />
                <p className="text-sm text-neutral-500">Memeriksa sesi...</p>
                </div>
            </div>
            );
        }

        return <>{children}</>;
}