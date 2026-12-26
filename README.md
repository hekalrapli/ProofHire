# ProofHire

Aplikasi web seleksi berbasis karya untuk Path Project Software Engineering Academya Arkavidia 11.0 (Milestone 1 & Milestone 2).

ProofHire menjalankan alur seleksi bertahap (*multi-stage*) dari awal hingga keputusan akhir untuk dua peran:
- **Recruiter**: membuat dan mengubah tantangan bertahap beserta rubrik berbobot 100%, ambang lulus (*passing threshold*), dan nilai minimum tiap kriteria (*min. score*); menilai karya; meninjau ringkasan hasil dan *audit log*; mengaktifkan kembali lamaran gugur dengan alasan wajib; serta meminta ringkasan karya berbasis AI (*fallback* aman jika layanan AI tidak tersedia).
- **Kandidat**: melamar tantangan, memantau *progress tracker* lintas tahap, mengirim tautan repositori dan ringkasan pada tahap aktif, serta membaca umpan balik kualitatif setelah ada keputusan tanpa melihat skor mentah maupun isi rubrik.

- **Aplikasi Live (Vercel):** https://proof-hire-nine.vercel.app/
- **Dokumentasi API:** [docs/api-contract.md](docs/api-contract.md)
- **Architecture Notes:** [docs/architecture-notes.md](docs/architecture-notes.md)
- **Postman API Collection:** [docs/api-collection/ProofHire.postman_collection.json](docs/api-collection/ProofHire.postman_collection.json)

## Tech Stack

- **Framework:** Next.js 16 (App Router & Route Handlers) + TypeScript
- **Styling:** Tailwind CSS
- **Database & ORM:** Supabase PostgreSQL (Transaction Pooler port `6543` untuk runtime, Direct/Session port `5432` untuk migration) + Prisma ORM 6
- **Autentikasi & Validasi:** `bcryptjs`, JSON Web Token (`jsonwebtoken`, HttpOnly cookie `proofhire_token`), dan Zod
- **Ringkasan AI:** Google Gemini API (`gemini-3.5-flash-lite` via REST backend)
- **Testing & CI:** Vitest + GitHub Actions (`.github/workflows/ci.yml`)

## Struktur Proyek

```text
prisma/
├── schema.prisma             # 10 tabel relasional & 5 enum (M1 + M2)
├── migrations/               # Riwayat Prisma migration
└── seed.ts                   # Skrip seed akun & data demo fiktif (idempoten)
docs/
├── api-contract.md           # Dokumentasi endpoint API M1 & M2
├── architecture-notes.md     # Catatan arsitektur, status, audit log, AI & refactor
└── api-collection/
    └── ProofHire.postman_collection.json
src/
├── app/
│   ├── api/                  # REST API Route Handlers
│   ├── (auth)/               # Halaman /login dan /register
│   └── (dashboard)/          # Halaman kandidat & recruiter
├── components/               # Komponen UI (auth, layout, candidate, recruiter)
├── services/                 # Logika bisnis & orkestrasi
├── repositories/             # Query & transaksi database via Prisma
├── validators/               # Skema validasi input (Zod)
├── lib/                      # Helper murni (scoring, stage-progression, api-auth, gemini-summary)
└── types/                    # Tipe TypeScript bersama
tests/                        # Unit test Vitest (scoring, stage evaluation, auth, AI, UI helpers)
```

## Menjalankan Secara Lokal

### Prasyarat

- Node.js v20 atau lebih baru
- npm
- Database PostgreSQL (Supabase Postgres)
- API key Google Gemini dari Google AI Studio (opsional jika hanya ingin menguji mode *fallback* AI)

### Langkah Setup

1. Clone repository dan install dependencies:

```bash
git clone https://github.com/hekalrapli/ProofHire.git
cd ProofHire
npm install
```

2. Salin `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Isi variabel berikut pada `.env`:
- `DATABASE_URL`: connection string Supabase Transaction Pooler (port `6543`, akhiran `?pgbouncer=true`).
- `DIRECT_URL`: connection string Supabase Session Pooler / Direct (port `5432`) untuk migration.
- `JWT_SECRET`: string acak minimal 32 karakter.
- `GEMINI_API_KEY`: API key dari Google AI Studio untuk fitur ringkasan karya AI.
- `GEMINI_MODEL`: nama model Gemini (default: `gemini-3.5-flash-lite`).

3. Jalankan Prisma migration dan isi data demo fiktif (*seed*):

```bash
npx prisma migrate deploy
npx prisma db seed
```

4. Jalankan server development:

```bash
npm run dev
```

Buka http://localhost:3000 di browser.

## Akun Demo Fiktif (Hasil `prisma/seed.ts`)

Skrip `npx prisma db seed` bersifat idempoten dan menyiapkan 1 tantangan 3 tahap (**Demo Milestone 2 — API Seleksi Karya**: *Penyaringan*, *Teknis*, *Final*) beserta 4 akun demo berikut (sandi default: `password123`, dapat diubah lewat env `PROOFHIRE_DEMO_PASSWORD`):

| Peran | Nama | Email | Kondisi Data Awal |
|---|---|---|---|
| Recruiter | Recruiter Demo | `recruiter.tes@example.com` | Pemilik tantangan 3 tahap |
| Kandidat | Raka | `raka.tes@example.com` | **BERJALAN** — lulus Tahap 1, karya Tahap 2 menunggu penilaian |
| Kandidat | Dimas | `dimas.tes@example.com` | **GUGUR** — gagal di Tahap 2 (skor 70,0 namun 1 kriteria di bawah `minScore`) |
| Kandidat | Siti | `siti.tes@example.com` | **DITERIMA** — lulus seluruh 3 tahap (*Penyaringan*, *Teknis*, *Final*) |

## Cara Mencoba Skenario Milestone 2

1. **Progress Tracker & Feedback Kualitatif (Kandidat):**
   - Masuk sebagai `raka.tes@example.com`, `dimas.tes@example.com`, atau `siti.tes@example.com`, lalu buka `/candidate/challenges`.
   - Periksa status keseluruhan (`Berjalan`, `Gugur`, `Diterima`), tahap terkunci/tidak dilanjutkan, dan kotak **Feedback** kualitatif (`Sangat baik`, `Baik`, `Cukup`, `Kurang`) tanpa skor mentah maupun bobot rubrik.
2. **Evaluasi Kelulusan, Perpindahan Tahap & Penguncian Rubrik (Recruiter):**
   - Masuk sebagai `recruiter.tes@example.com`, buka `/recruiter/challenges`, pilih **Demo Milestone 2 — API Seleksi Karya**.
   - Nilai karya **Raka** di Tahap 2: jika skor >= `70,0` dan semua kriteria >= `3`, Raka otomatis maju ke Tahap 3 (`Final`, status `Belum kirim karya`).
   - Klik tombol **Ubah** di kanan dropdown tantangan untuk melihat status **Rubrik terkunci** dan **Urutan tahap terkunci**.
3. **Ringkasan Hasil, Audit Log & Aktivasi Kembali:**
   - Pada karya **Dimas** (status `Gugur`), klik **Ringkasan hasil penilaian →** (`/recruiter/applications/[id]`).
   - Periksa tabel nilai (penanda merah pada kriteria `2 < 3`) dan panel **Audit log** di kanan.
   - Klik **Aktifkan kembali**, isi alasan wajib, lalu simpan — status kembali `Berjalan` dan tercatat eksplisit di audit log.
4. **Ringkasan AI (Berhasil, Cache & Fallback):**
   - Di halaman **Penilaian Karya**, klik **Generate summary** pada karya Raka untuk memanggil Gemini API (membaca README repo + ringkasan kandidat). Muat ulang halaman untuk memastikan hasil langsung dimuat dari cache database; klik **Regenerate** untuk membuat ulang.
   - Untuk menguji kondisi *fallback*, jalankan server dengan `GEMINI_API_KEY` tidak valid (misal di PowerShell: `$env:GEMINI_API_KEY="invalid"; npm run dev`) lalu klik **Generate summary** / **Regenerate** — akan tampil **`AI summary tidak tersedia.`** sementara teks asli kandidat dan form penilaian tetap berjalan normal.

## Pengujian Otomatis & API Collection

- **Unit Test (Vitest):**
  ```bash
  npm test
  ```
  Menjalankan seluruh 105 unit test di folder `tests/` dan `src/lib/` (perhitungan skor berbobot, evaluasi kelulusan & perpindahan tahap, guard autentikasi, validasi form tantangan, ringkasan hasil/audit, serta layanan AI summary & fallback).
- **Postman Collection:**
  1. Import `docs/api-collection/ProofHire.postman_collection.json` ke Postman.
  2. Buat environment lokal berisi `baseUrl` (default `http://localhost:3000/api`) dan `demoPassword` (misal `password123`) — file collection tidak menyimpan password/token.
  3. Aktifkan *Cookie Jar* Postman, lalu jalankan 3 folder secara terpisah: **Alur seleksi** (26 request), **AI sukses dan cache** (4 request), dan **AI fallback dan penilaian** (8 request).

## Perintah Berguna

- `npm run dev` — menjalankan server lokal (memakai database & Gemini API asli; tambahkan `PROOFHIRE_CANDIDATE_MOCK=1` atau `PROOFHIRE_RECRUITER_MOCK=1` hanya jika ingin pratinjau UI mock)
- `npm test` — menjalankan seluruh unit test Vitest
- `npm run lint` — menjalankan ESLint
- `npm run build` — memeriksa TypeScript dan build production
- `npx prisma studio` — membuka antarmuka database di browser
