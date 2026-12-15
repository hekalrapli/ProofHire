# ProofHire

Aplikasi web seleksi berbasis karya untuk Path Project Software Engineering Academya Arkavidia 11.0 (Milestone 1). Alur yang dirancang mencakup dua peran: **Recruiter** membuat tantangan dan menilai karya berdasarkan rubrik; **Kandidat** memilih tantangan, melamar, lalu mengirim karya.

## Status saat ini

Halaman login, registrasi, dan tantangan kandidat tersedia. Halaman kandidat membaca data contoh di server; lamaran dan pengiriman karya disimulasikan di browser. API autentikasi, halaman recruiter, dan penyimpanan lamaran/karya belum tersedia di checkout ini. Layout kandidat belum memakai `RoleGuard`, jadi demo bisa dibuka tanpa sesi.

## Menjalankan secara lokal

Prasyarat: Node.js 20.9 atau lebih baru dan npm. Jalankan dari root repositori:

```bash
npm install
npm run dev
```

Buka [daftar tantangan kandidat](http://localhost:3000/candidate/challenges) secara langsung. Pilih **CLI Parser Log Server Terdistribusi** atau buka [tautan detailnya](http://localhost:3000/candidate/challenges?id=chl_03) untuk mencoba melamar dan mengirim karya. Saat halaman di-reload, pilihan tantangan tetap sama dan progres kembali ke data contoh.

Untuk pekerjaan yang menyentuh database PostgreSQL, buat `.env` dari `.env.example` dan isi `DATABASE_URL` untuk koneksi aplikasi, `DIRECT_URL` untuk koneksi migrasi, serta `JWT_SECRET` saat mengintegrasikan autentikasi. Aktifkan hanya pada database pengembangan:

```bash
cp .env.example .env
npx prisma generate
npx prisma migrate dev
```

### Verifikasi

- `npm run lint` — ESLint untuk seluruh repositori.
- `npx next typegen` lalu `npx tsc --noEmit --incremental false` — menghasilkan tipe route Next.js dan memeriksa TypeScript tanpa build lengkap.
- `npm run build` — build produksi dan pemeriksaan tipe.
- `npm run start` — menjalankan hasil build produksi.
- `npx prisma studio` — melihat data di database pengembangan yang dikonfigurasi.

## Panduan untuk AI agent

Stack: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, dan Prisma 6 dengan PostgreSQL. `bcryptjs`, `jsonwebtoken`, dan Zod sudah tercantum sebagai dependensi untuk fitur backend; keberadaan dependensi itu tidak berarti endpoint sudah tersedia.

### Entry point dan routing

`src/app/` memakai routing berdasarkan file. Folder `(auth)` dan `(dashboard)` hanya mengelompokkan route dan tidak muncul di URL. Alias `@/` menunjuk ke `src/`.

| URL | File | Tanggung jawab |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | Merender `RoleGuard` tanpa peran tetap supaya pengguna diarahkan sesuai sesi. |
| `/login` | `src/app/(auth)/login/page.tsx` | Membungkus `LoginForm` dengan layout halaman login. |
| `/register` | `src/app/(auth)/register/page.tsx` | Membungkus `RegisterForm` dengan layout halaman registrasi. |
| `/candidate/challenges` | `src/app/(dashboard)/candidate/challenges/page.tsx` | Daftar dan detail tantangan. Gunakan `?id=chl_03` untuk membuka pilihan tertentu. Di desktop, panel kanan menampilkan tantangan pertama jika belum ada pilihan. |

- `src/app/layout.tsx`: layout global, metadata, bahasa dokumen, font Geist, dan warna dasar halaman.
- `src/app/globals.css`: impor Tailwind dan gaya font dasar. `src/app/icon.svg` adalah ikon aplikasi.
- `src/app/(dashboard)/candidate/layout.tsx`: menampilkan sidebar dan isi halaman kandidat. Profil sidebar masih memakai nama dan peran contoh.

### Alur kandidat

Halaman kandidat membaca ringkasan daftar dan satu detail dari `src/lib/mock/candidate-challenges.ts`. Tipe daftar, detail, dan progres ada di `src/types/candidate.ts`. `loading.tsx`, `error.tsx`, dan `not-found.tsx` menangani state halaman. Tautan lama `/candidate/challenges/:id` dialihkan ke `?id=...` dari `next.config.ts`.

- `src/components/candidate/ChallengeWorkspace.tsx`: menampilkan split-view, daftar dan badge, serta menyimpan perubahan progres selama navigasi.
- `src/components/candidate/ChallengeDetail.tsx`: menampilkan instruksi, aksi lamar, dan konfirmasi karya. Lamaran dan kiriman masih disimulasikan.
- `src/components/candidate/SubmitWorkForm.tsx`: memvalidasi tautan HTTP(S) dan ringkasan, serta menjaga isian ketika pengiriman gagal.

Di mobile, daftar dan detail tampil bergantian. Progres lamar dan kirim karya hilang setelah reload; ID di URL tetap menentukan detail yang dibuka.

Endpoint backend yang belum disambungkan: `GET /api/challenges`, `GET /api/challenges/:id`, `POST /api/challenges/:id/applications`, dan `POST /api/challenges/:id/submissions`. Detail kandidat membaca informasi tahap, lamaran, dan karya miliknya tanpa rubrik maupun skor.

### Autentikasi dan navigasi

- `src/components/auth/LoginForm.tsx`: mengirim `email` dan `password`.
- `src/components/auth/RegisterForm.tsx`: mengirim `name`, `email`, `password`, dan `role`. Peran yang tersedia: `CANDIDATE` dan `RECRUITER`.
- `src/components/auth/RoleGuard.tsx`: mengecek sesi dan menampilkan loading. Tanpa `allowedRole`, guard mengalihkan pengguna ke halaman perannya. Jika dibungkuskan ke layout dengan `allowedRole`, guard baru menampilkan isi saat peran cocok. Otorisasi data tetap tanggung jawab API server.
- `src/components/layout/Sidebar.tsx`: menu berdasarkan role, penanda route aktif, serta tombol keluar yang meminta logout dan mengalihkan ke `/login`.

| Request yang dipanggil frontend | Pemanggil | Respons yang dibaca |
| --- | --- | --- |
| `POST /api/auth/login` | `LoginForm` | `data.user.role` pada sukses; `error.message` jika tersedia pada gagal. |
| `POST /api/auth/register` | `RegisterForm` | `data.user.role` pada sukses; `error.message` jika tersedia pada gagal. |
| `GET /api/auth/me` | `RoleGuard`, dipakai oleh halaman `/` | `data.user.role` dari sesi. |
| `POST /api/auth/logout` | `Sidebar` | Body tidak dibaca; UI beralih ke `/login` setelah percobaan logout. |

Tabel tersebut mendokumentasikan ekspektasi frontend. `src/app/api/` hanya berisi `.gitkeep`. Redirect dan navigasi untuk `/recruiter/challenges` serta `/recruiter/challenges/new` belum punya halaman tujuan. Belum ada seed atau akun uji yang dapat dipakai.

### Database dan pembagian tanggung jawab

- `prisma/schema.prisma`: definisi model PostgreSQL. `User` berperan sebagai recruiter atau kandidat. `Challenge` memiliki `Stage` dan menerima `Application`; `Stage` memiliki `Criterion` berbobot. `Application` memiliki `Submission` per tahap. `Assessment` menyimpan penilaian submission dan `AssessmentScore` menyimpan nilai per kriteria.
- `prisma/migrations/20261213151157_init_schema/migration.sql`: migrasi awal yang membuat skema. `prisma/migrations/migration_lock.toml` mencatat provider PostgreSQL.
- `src/lib/prisma.ts`: membuat satu `PrismaClient` dan menggunakannya kembali saat hot reload di development. Gunakan dari kode server.
- `src/services/`, `src/repositories/`, dan `src/validators/` masih kosong. Folder ini disiapkan untuk logika bisnis, akses database, dan validasi input.

### Konfigurasi repositori

- `package.json` dan `package-lock.json`: scripts npm, dependensi, dan versi yang dikunci.
- `next.config.ts`: loader Tailwind untuk Turbopack dan redirect URL detail lama. `tsconfig.json`: pengaturan TypeScript dan alias `@/`. `eslint.config.mjs`: aturan lint Next.js dan TypeScript.
- `.env.example`: template konfigurasi lingkungan. `.gitignore`: mengecualikan `.env`, dependency, dan output build seperti `.next/`. `public/`: tempat aset statis, saat ini hanya `.gitkeep`.
- `.github/pull_request_template.md`: template PR. `AGENTS.md`: instruksi agen, termasuk membaca panduan versi Next.js yang terpasang di `node_modules/next/dist/docs/` sebelum mengubah kode Next.js.
