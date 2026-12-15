"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    async function redirectBySession() {
      try {
        const res = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
        });

        if (!res.ok) {
          router.replace("/login");
          return;
        }

        const result = await res.json();
        const role = result?.data?.user?.role;

        if (role === "RECRUITER") {
          router.replace("/recruiter/challenges");
        } else if (role === "CANDIDATE") {
          router.replace("/candidate/challenges");
        } else {
          router.replace("/login");
        }
      } catch {
        router.replace("/login");
      }
    }

    redirectBySession();
  }, [router]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="flex max-w-md flex-col items-center text-center">
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 text-sm font-semibold text-white">
          P
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          ProofHire
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Platform seleksi berbasis karya. Starter project siap dikembangkan.
        </p>
      </div>
    </main>
  );
}
