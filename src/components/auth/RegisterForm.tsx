"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type Role = "RECRUITER" | "CANDIDATE";

const roleOptions: { value: Role; label: string }[] = [
  { value: "CANDIDATE", label: "Kandidat" },
  { value: "RECRUITER", label: "Recruiter" },
];

const labelClassName = "mb-1.5 block text-sm font-medium text-neutral-800";
const inputClassName =
  "w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none disabled:bg-neutral-50 disabled:text-neutral-500";

export default function RegisterForm() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("CANDIDATE");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;

    setError(null);

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (!name || !email || !password) {
      setError("Semua kolom wajib diisi.");
      return;
    }

    if (password.length < 8) {
      setError("Kata sandi minimal 8 karakter.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const result = await response.json();

      if (!response.ok) {
        setError(result?.error?.message || "Gagal mendaftar. Coba lagi.");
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
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
      <header className="mb-6 text-center">
        <p className="text-sm font-medium text-neutral-500">ProofHire</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-900">
          Buat akun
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
        <fieldset aria-describedby="role-description">
          <legend className={labelClassName}>Peran</legend>
          <div className="grid grid-cols-2 rounded-lg bg-neutral-100 p-1">
            {roleOptions.map((option) => {
              const isSelected = option.value === role;

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isSelected}
                  disabled={isLoading}
                  onClick={() => setRole(option.value)}
                  className={`rounded-md py-2 text-sm font-medium transition ${
                    isSelected
                      ? "bg-white text-neutral-900 shadow-xs"
                      : "text-neutral-500 hover:text-neutral-900"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          <p id="role-description" className="mt-1.5 text-xs text-neutral-500">
            Tidak dapat diubah setelah daftar.
          </p>
        </fieldset>

        <div>
          <label htmlFor="name" className={labelClassName}>
            Nama
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            placeholder="Nama lengkap"
            disabled={isLoading}
            className={inputClassName}
          />
        </div>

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
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="Min. 8 karakter"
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
            {isLoading ? "Memproses..." : "Daftar"}
          </button>
        </div>
      </form>

      <p className="mt-6 text-center text-sm text-neutral-500">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-medium text-neutral-900 underline-offset-4 hover:underline"
        >
          Masuk
        </Link>
      </p>
    </div>
  );
}
