# Architecture Notes — ProofHire (Milestone 2)

Dokumen ini menjelaskan pemisahan tanggung jawab antar lapisan, desain status & audit log, integrasi ringkasan AI beserta mekanisme *fallback*, serta catatan perubahan struktur (*refactor*) dari Milestone 1 ke Milestone 2.

## 1. Pemisahan Tanggung Jawab Lapisan

Seluruh akses database dan layanan eksternal berjalan melalui backend Next.js API Routes. Supabase digunakan murni sebagai PostgreSQL (tanpa Supabase Auth, RLS, atau PostgREST bawaan).

| Lapisan | Direktori | Tanggung Jawab |
|---|---|---|
| **Antarmuka (Frontend)** | `src/app/(auth)/`, `src/app/(dashboard)/`, `src/components/` | Menampilkan layar kandidat & recruiter, proteksi peran di sisi klien (`RoleGuard`), validasi awal form, serta state memuat, gagal, dan berhasil. |
| **API Route Handlers** | `src/app/api/` | Memeriksa sesi & peran lewat helper bersama (`src/lib/api-auth.ts`), memvalidasi payload lewat Zod (`src/validators/`), memanggil service, dan memetakan status HTTP. |
| **Domain / Pure Logic** | `src/lib/scoring.ts`, `src/lib/stage-progression.ts` | Fungsi murni tanpa ketergantungan database: perhitungan skor berbobot, evaluasi kelulusan (`passingThreshold` & `minScore`), pemetaan umpan balik kualitatif, dan aturan transisi tahap. Dapat diuji langsung dengan Vitest. |
| **Service Layer** | `src/services/` | Mengoordinasikan aturan bisnis, otorisasi kepemilikan tantangan, pembentukan respons sesuai hak akses peran, serta orkestrasi cache & panggilan AI (`submission-summaries.ts`). |
| **Repository & Database** | `src/repositories/`, `prisma/` | Query Prisma, transaksi `Serializable` untuk operasi multi-tabel, migration SQL + `CHECK` constraint, dan skrip seed idempoten. |

## 2. Model Status 3 Tingkat & Konsistensi Transaksi

Untuk menghindari ambiguitas pada seleksi bertahap, status dipisahkan ke tiga tingkat:

1. **Status keseluruhan lamaran (`applications.status`):** `BERJALAN`, `GUGUR`, atau `DITERIMA`.
2. **Penunjuk tahap aktif (`applications.current_stage_id`):** merujuk ke `stages.id` yang sedang diikuti kandidat.
3. **Progres per tahap (`BELUM_KIRIM`, `MENUNGGU_PENILAIAN`, `DINILAI`):** diturunkan secara deterministik oleh `getStageProgress()` dari keberadaan `Submission` dan `Assessment` pada pasangan `(application_id, stage_id)` agar status tahap tidak pernah tidak sinkron dengan data kiriman/penilaian.

### Aturan Penilaian, Penguncian & Audit Log

- **Rumus skor & kelulusan:** `finalScore = Round1(sum(weight_i * score_i / 5))` skala `0–100`. Kandidat dinyatakan `LOLOS` jika `finalScore >= passingThreshold` **dan** seluruh kriteria memenuhi `score >= minScore`.
- **Transaksi atomik (`Serializable`):** Pada `POST /api/submissions/:id/assessment`, penguncian rubrik (`stages.rubric_locked_at`), penyimpanan `assessments` + `assessment_scores`, pembaruan `applications` (`status` & `current_stage_id`), dan penulisan dua entri `application_audit_logs` (`ASSESSMENT_SAVED` oleh `RECRUITER` diikuti hasil keputusan `STAGE_ADVANCED` / `APPLICATION_REJECTED` / `APPLICATION_ACCEPTED` oleh `SYSTEM`) dijalankan dalam satu transaksi. Jika salah satu gagal, seluruh perubahan di-rollback.
- **Integritas rubrik & urutan tahap:** `PATCH /api/challenges/:id` dijalankan dalam transaksi `Serializable`, menolak perubahan rubrik/threshold pada tahap yang sudah dinilai (`409 RUBRIC_LOCKED`) dan menolak perubahan urutan tahap setelah ada kandidat yang berpindah tahap (`409 STAGE_ORDER_LOCKED`).
- **Aktivasi kembali lamaran gugur:** `POST /api/applications/:id/reactivate` hanya mengizinkan status `GUGUR` oleh recruiter pemilik dengan `reason` wajib diisi, mengembalikan status ke `BERJALAN` pada tahap tempat kandidat gugur, dan mencatat entri `APPLICATION_REACTIVATED` dengan alasan eksplisit.
- **Batas akses kandidat:** Pada `GET /api/challenges/:id` untuk kandidat, skor mentah, bobot, dan `minScore` tidak pernah disertakan; backend menerjemahkan nilai 1–5 ke label kualitatif (`1–2: Kurang`, `3: Cukup`, `4: Baik`, `5: Sangat baik`) melalui `mapQualitativeFeedback()`.

## 3. Rancangan Integrasi Ringkasan AI & Mekanisme Fallback

Seluruh pemanggilan AI berlangsung di backend (`src/services/submission-summaries.ts` dan `src/lib/gemini-summary.ts`) sehingga `GEMINI_API_KEY` tidak pernah terekspos ke browser:

1. **Pemeriksaan kepemilikan & cache:** Backend memverifikasi bahwa submission milik tantangan recruiter yang login. Jika baris `submission_ai_summaries` sudah ada dan `regenerate === false`, hasil tersimpan langsung dikembalikan tanpa memanggil Gemini.
2. **Pengambilan README aman:** Backend hanya mengizinkan origin `https://github.com` (tanpa kredensial URL, `redirect: "error"`, timeout 2,5 detik, batas baca 16 KB, mencoba cabang `main` lalu `master`). Jika README gagal diambil, ringkasan tetap diproses dari ringkasan teks kandidat dan menambahkan catatan *"README repositori belum bisa diverifikasi."* di daftar `needsVerification`.
3. **Panggilan Gemini API & batas waktu:** Memanggil endpoint `generateContent` (`GEMINI_MODEL`, default `gemini-3.5-flash-lite`) dengan `responseMimeType: "application/json"` dan skema JSON terstruktur (`techStack`, `claimedFeatures`, `needsVerification`) dalam satu anggaran batas waktu **8 detik** (`AbortSignal.timeout(8_000)`) dan maksimum **1 kali percobaan ulang** untuk error sementara (`408`/`429`/`5xx`/jaringan/respons tidak valid). Prompt sistem memperlakukan README dan ringkasan sebagai data untuk mencegah *prompt injection*.
4. **Pemulihan (*Fallback*):** Jika panggilan AI tetap gagal, backend mengembalikan `200 OK` dengan `{ status: "UNAVAILABLE", cached: false, message: "AI summary tidak tersedia.", rawSubmission }` tanpa menghapus cache lama. Antarmuka menampilkan pesan peringatan sementara teks asli kandidat dan form penilaian rubrik tetap dapat digunakan seperti biasa.

## 4. Ringkasan Refactor dari Milestone 1 ke Milestone 2

1. **Sentralisasi autentikasi & helper error API (`src/lib/api-auth.ts`):** Menghapus duplikasi pembacaan cookie `proofhire_token`, cek peran, dan helper `fail()` yang sebelumnya berulang di seluruh 9 file route handler M1.
2. **Ekstraksi logika skor & transisi tahap (`src/lib/scoring.ts`, `src/lib/stage-progression.ts`):** Memisahkan perhitungan skor yang sebelumnya inline di `src/services/assessments.ts` serta aturan kelulusan/transisi ke fungsi murni yang diuji mandiri oleh Vitest.
3. **Evolusi tantangan single-stage ke multi-stage (`src/services/challenges.ts`, `src/repositories/challenges.ts`, `src/components/recruiter/ChallengeForm.tsx`):** Mengganti asumsi satu tahap (`stages[0]`) menjadi daftar tahap dinamis dengan penguncian rubrik dan urutan.
4. **Pembersihan siklus pemuatan data klien (`src/lib/use-api-data.ts`, `src/lib/api-client.ts`):** Menangani pembatalan efek *unmount* secara bersih agar tidak menimbulkan peringatan `unhandledRejection: AbortError` di mode development Next.js 16 serta menyeragamkan pesan kesalahan jaringan.
