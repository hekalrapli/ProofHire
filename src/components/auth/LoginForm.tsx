"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const labelClassName = "mb-1.5 block text-sm font-medium text-neutral-800";
const inputClassName =
  "w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none disabled:bg-neutral-50 disabled:text-neutral-500";

const demoAccounts = [
  { role: "candidate", label: "Kandidat", email: "raka.tes@example.com" },
  { role: "recruiter", label: "Recruiter", email: "recruiter.tes@example.com" },
] as const;
type LoginSource = "manual" | (typeof demoAccounts)[number]["role"];

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pendingLogin, setPendingLogin] = useState<LoginSource | null>(null);
  const isLoading = pendingLogin !== null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    void signIn(email, password, "manual");
  }

  async function signIn(email: string, password: string, source: LoginSource) {
    if (isLoading) return;
    setError(null);

    if (!email || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }

    setPendingLogin(source);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();

      if (!response.ok) {
        setError(
          source !== "manual" && response.status === 401
            ? "Akun contoh belum tersedia di database ini."
            : result?.error?.message || "Email atau kata sandi salah.",
        );
        return;
      }

      const destination =
        result.data.user.role === "RECRUITER"
          ? "/recruiter/challenges"
          : "/candidate/challenges";

      router.push(destination);
      router.refresh();
    } catch {
      setError("Koneksi gagal. Coba lagi.");
    } finally {
      setPendingLogin(null);
    }
  }

  return (
    <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
      <header className="mb-6 text-center">
        <p className="text-sm font-medium text-neutral-500">ProofHire</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-900">
          Masuk
        </h1>
      </header>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <form method="post" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className={labelClassName}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="nama@email.com"
            disabled={isLoading}
            className={inputClassName}
          />
        </div>

        <div>
          <label htmlFor="password" className={labelClassName}>
            Kata sandi
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            disabled={isLoading}
            className={inputClassName}
          />
        </div>

        <div className="flex justify-center pt-1">
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-lg bg-neutral-900 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pendingLogin === "manual" ? "Memproses..." : "Masuk"}
          </button>
        </div>
      </form>

      <section aria-labelledby="demo-login-heading" className="mt-6 border-t border-neutral-200 pt-5">
        <h2 id="demo-login-heading" className="text-center text-sm font-medium text-neutral-800">
          Masuk dengan akun contoh
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {demoAccounts.map(({ role, label, email }) => (
            <button
              key={role}
              type="button"
              disabled={isLoading}
              onClick={() => signIn(email, "password123", role)}
              className="rounded-lg border border-neutral-300 px-2 py-2.5 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pendingLogin === role ? "Memproses..." : label}
            </button>
          ))}
        </div>
      </section>

      <p className="mt-6 text-center text-sm text-neutral-500">
        Belum punya akun?{" "}
        <Link
          href="/register"
          className="font-medium text-neutral-900 underline-offset-4 hover:underline"
        >
          Daftar
        </Link>
      </p>
    </div>
  );
}
