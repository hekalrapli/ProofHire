# ProofHire

Aplikasi web seleksi berbasis karya untuk Path Project Software Engineering Academya Arkavidia 11.0 (Milestone 1). Mendukung satu siklus seleksi penuh untuk dua peran: **Recruiter** (membuat tantangan beserta rubrik berbobot dan menilai karya) dan **Kandidat** (melihat tantangan, melamar, dan mengirim tautan karya).

## Tech Stack

- **Framework**: Next.js (App Router & API Routes) + TypeScript
- **Styling**: Tailwind CSS
- **Database & ORM**: PostgreSQL (Supabase) + Prisma ORM
- **Autentikasi**: `bcryptjs` & JSON Web Token (`jsonwebtoken`)
- **Validasi**: Zod

## Struktur Proyek

```text
prisma/
└── schema.prisma       # Definisi skema database & migration
src/
├── app/
│   ├── api/            # Route handler REST API
│   └── ...             # Halaman frontend (App Router)
├── components/         # Komponen UI
├── services/           # Logika bisnis (validasi rubrik, perhitungan skor, dll.)
├── repositories/       # Operasi akses database melalui Prisma
├── validators/         # Skema validasi input (Zod)
├── lib/                # Utilitas bersama (Prisma client, helper auth, dll.)
└── types/              # Tipe TypeScript bersama
```

## Menjalankan Secara Lokal

### Prasyarat

- Node.js v20 atau lebih baru
- npm
- Database PostgreSQL (Supabase Postgres)

### Langkah Setup

1. Clone repository dan install dependencies:

```bash
git clone <url-repository>
cd <nama-folder-repo>
npm install
```

2. Buat file `.env` dari template:

```bash
cp .env.example .env
```

Isi variabel berikut pada file `.env`:
- `DATABASE_URL`: connection string PostgreSQL Supabase (Transaction pooler, port `6543`, dengan `?pgbouncer=true`).
- `DIRECT_URL`: connection string PostgreSQL Supabase (Session pooler / Direct connection, port `5432`) untuk migration.
- `JWT_SECRET`: string acak minimal 32 karakter untuk menandatangani token JWT.

3. Generate Prisma Client dan jalankan migration database:

```bash
npx prisma generate
npx prisma migrate dev
```

*(Jika file `prisma/seed.ts` sudah tersedia, isi data awal dengan `npx prisma db seed`.)*

4. Jalankan server lokal:

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

**Preview kandidat Milestone 2:** Saat `npm run dev`, buka
[http://localhost:3000/candidate/challenges](http://localhost:3000/candidate/challenges)
untuk mencoba lima tantangan mock tanpa login atau database. Melamar dan mengirim
karya hanya mengubah data mock di tab tersebut; reload mengembalikannya ke awal.
Untuk memakai API dan akun asli di development, jalankan `PROOFHIRE_CANDIDATE_MOCK=0 npm run dev`.

**Preview recruiter Milestone 2:** Saat `npm run dev`, buka
[http://localhost:3000/recruiter/challenges](http://localhost:3000/recruiter/challenges)
untuk mencoba layar recruiter dengan data mock: membuat dan mengubah tantangan multi-stage,
menilai karya, AI summary, serta mengaktifkan kembali lamaran yang gugur. AI summary untuk
karya Dimas Saputra selalu gagal supaya tampilan fallback-nya bisa dilihat. Reload mengembalikan
data ke awal. Untuk memakai API dan akun asli, jalankan `PROOFHIRE_RECRUITER_MOCK=0 npm run dev`.

## Akun Uji Coba Lokal

Di halaman [Masuk](http://localhost:3000/login), pilih **Kandidat** atau **Recruiter** di bagian **Masuk dengan akun contoh**. Jika database pengembangan baru, buat kedua akun berikut di halaman [Daftar](http://localhost:3000/register) agar tombol bisa digunakan.

| Peran | Email | Password |
|---|---|---|
| Recruiter | `recruiter.tes@example.com` | `password123` |
| Kandidat | `raka.tes@example.com` | `password123` |

### Coba Satu Siklus Seleksi

1. Sebagai recruiter, buat tantangan dengan empat kriteria berbobot `35`, `25`, `20`, dan `20`.
2. Sebagai kandidat, buka tantangan, lamar, lalu kirim tautan repositori dan ringkasan. Muat ulang halaman untuk melihat status **Karya terkirim**.
3. Sebagai recruiter, pilih tantangan dan kiriman di **Penilaian Karya**, beri nilai `5`, `4`, `4`, dan `4`, lalu simpan. Skor dari backend adalah `87,0 / 100`.

## Perintah Berguna

- `npm run dev` — menjalankan server development
- `npm run build` — memeriksa build production
- `npm run lint` — menjalankan ESLint
- `npx prisma studio` — membuka antarmuka database lokal di browser
