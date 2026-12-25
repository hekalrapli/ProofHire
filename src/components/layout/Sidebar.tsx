"use client";

import { ClipboardCheck, Compass, FilePlus, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import ProofHireMark from "./ProofHireMark";

interface SidebarProps {
  userName: string;
  userRole: "CANDIDATE" | "RECRUITER";
  showLogout?: boolean;
}

export default function Sidebar({ userName, userRole, showLogout = true }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const initials = userName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

  const navItems =
    userRole === "RECRUITER"
      ? [
          { label: "Buat Tantangan", href: "/recruiter/challenges/new", icon: FilePlus },
          { label: "Penilaian Karya", href: "/recruiter/challenges", icon: ClipboardCheck },
        ]
      : [{ label: "Tantangan", href: "/candidate/challenges", icon: Compass }];
  // Halaman ubah tantangan dan ringkasan hasil dibuka dari Penilaian Karya.
  const activeHref = userRole === "RECRUITER" && pathname !== "/recruiter/challenges/new"
    ? "/recruiter/challenges"
    : pathname;

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // tetap arahkan ke login meskipun request gagal
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <aside className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-white px-4 py-3 lg:sticky lg:top-0 lg:h-dvh lg:w-56 lg:flex-col lg:items-stretch lg:border-r lg:border-b-0 lg:py-5 xl:w-60">
      <div>
        <p className="flex items-center gap-2 px-2 text-sm font-semibold text-neutral-900">
          <ProofHireMark className="size-5 text-xs" />
          ProofHire
        </p>

        <nav className="mt-2 space-y-1 lg:mt-6" aria-label="Navigasi dashboard">
          {navItems.map((item) => {
            const isActive = activeHref === item.href;
            const NavIcon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href ? "page" : isActive ? "true" : undefined}
                className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium transition ${
                  isActive
                      ? "bg-stone-100 text-stone-900"
                    : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                }`}
              >
                <NavIcon aria-hidden="true" className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex min-w-0 items-center justify-between gap-2 lg:border-t lg:border-neutral-200 lg:pt-4">
        <div className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-neutral-100 text-xs font-medium text-neutral-600">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-neutral-900">{userName}</p>
            <p className="text-xs text-neutral-600">
              {userRole === "RECRUITER" ? "Recruiter" : "Kandidat"}
            </p>
          </div>
        </div>

        {showLogout && <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          aria-label={isLoggingOut ? "Keluar..." : "Keluar"}
          title="Keluar"
          className="grid size-8 shrink-0 place-items-center rounded-lg text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-50"
        >
          <LogOut aria-hidden="true" className="size-4" />
        </button>}
      </div>
    </aside>
  );
}
