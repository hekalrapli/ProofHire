import Link from "next/link";

export default function ChallengeNotFound() {
  return (
    <section className="mx-auto max-w-3xl space-y-3 px-4 py-8 sm:px-8">
      <h1 className="text-2xl font-semibold text-neutral-900">
        Tantangan tidak ditemukan
      </h1>
      <p className="text-sm text-neutral-600">
        Cek kembali tautannya atau pilih tantangan lain dari daftar.
      </p>
      <Link
        href="/candidate/challenges"
        className="inline-block text-sm font-medium text-neutral-900 underline underline-offset-4"
      >
        Kembali ke daftar tantangan
      </Link>
    </section>
  );
}
