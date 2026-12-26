# Dokumentasi API Contract — ProofHire (Milestone 1 & 2)

- **Base URL lokal:** `http://localhost:3000/api`
- **Base URL production:** `https://proof-hire-nine.vercel.app/api`
- **Mekanisme autentikasi:** HttpOnly cookie `proofhire_token` (JWT HS256, masa berlaku 24 jam, `SameSite=Lax`).
- **Format respons standar:**
  - Sukses: `{ "data": ... }`
  - Gagal: `{ "error": { "code": "ERROR_CODE", "message": "Pesan bahasa Indonesia" } }`

## 1. Daftar Seluruh Endpoint

| Kelompok | Method & Path | Akses | Ringkasan | Status Code |
|---|---|---|---|---|
| Auth | `POST /api/auth/register` | Publik | Daftar akun baru (`RECRUITER` atau `CANDIDATE`), setel cookie sesi | `201`, `400`, `409` |
| Auth | `POST /api/auth/login` | Publik | Verifikasi email & sandi (`bcryptjs`), setel cookie sesi | `200`, `400`, `401` |
| Auth | `GET /api/auth/me` | Login | Kembalikan profil akun yang sedang aktif | `200`, `401` |
| Auth | `POST /api/auth/logout` | Login | Hapus cookie sesi `proofhire_token` | `200`, `401` |
| Tantangan | `POST /api/challenges` | Recruiter | Buat tantangan 1 atau beberapa tahap (`stages[]`), total bobot wajib `100%` per tahap | `201`, `400`, `401`, `403` |
| Tantangan | `PATCH /api/challenges/:id` | Recruiter pemilik | Ubah tantangan/tahap/rubrik; tolak jika rubrik atau urutan tahap sudah terkunci | `200`, `400`, `401`, `403`, `404`, `409` |
| Tantangan | `GET /api/challenges` | Login | Kandidat: daftar semua tantangan + `applicationStatus` (`NOT_APPLIED`/`BERJALAN`/`GUGUR`/`DITERIMA`). Recruiter: daftar tantangan miliknya + `submissionCount` | `200`, `401` |
| Tantangan | `GET /api/challenges/:id` | Login | Kandidat: progress lintas tahap + umpan balik kualitatif tanpa skor/rubrik. Recruiter pemilik: semua tahap, status kunci, kiriman, penilaian, dan cache `aiSummary` | `200`, `401`, `403`, `404` |
| Lamaran | `POST /api/challenges/:id/applications` | Kandidat | Melamar tantangan (1x per tantangan), setel `status = BERJALAN` & `currentStageId = tahap 1` | `201`, `401`, `403`, `404`, `409` |
| Kiriman | `POST /api/challenges/:id/submissions` | Kandidat | Kirim tautan repositori & ringkasan pada tahap aktif `BELUM_KIRIM` saat lamaran `BERJALAN`; catat audit log `SUBMISSION_CREATED` | `201`, `400`, `401`, `403`, `404`, `409` |
| Penilaian | `POST /api/submissions/:id/assessment` | Recruiter pemilik | Transaksi atomik: kunci rubrik tahap, simpan nilai 1–5, hitung skor berbobot, evaluasi kelulusan, update status/tahap lamaran, catat audit log | `200`, `400`, `401`, `403`, `404`, `409` |
| Ringkasan | `GET /api/applications/:id/summary` | Recruiter pemilik | Ambil hasil per tahap (skor, threshold, kriteria + `minScore`) & kronologi `auditLogs` | `200`, `401`, `403`, `404` |
| Koreksi | `POST /api/applications/:id/reactivate` | Recruiter pemilik | Aktifkan kembali lamaran `GUGUR` → `BERJALAN` dengan alasan wajib + catat audit log `APPLICATION_REACTIVATED` | `200`, `400`, `401`, `403`, `404`, `409` |
| Ringkasan AI | `POST /api/submissions/:id/ai-summary` | Recruiter pemilik | Ambil cache ringkasan AI atau panggil Gemini API (timeout 8 detik, max 1x retry), kembalikan fallback aman bila gagal | `200`, `400`, `401`, `403`, `404` |

## 2. Contoh Request & Response Endpoint Inti Milestone 2

### `POST /api/challenges` (Multi-Stage)
```json
// Request
{
  "title": "REST API Layanan Antrean Klinik",
  "targetRole": "Backend Engineer (Entry Level)",
  "description": "Klinik mitra melayani 400+ pasien per hari...",
  "stages": [
    {
      "title": "Penyaringan",
      "instructions": "Jelaskan masalah dan rancangan API.",
      "passingThreshold": 70,
      "criteria": [
        { "name": "Fungsionalitas", "weight": 50, "minScore": 3 },
        { "name": "Kualitas kode", "weight": 50, "minScore": 3 }
      ]
    },
    {
      "title": "Teknis",
      "instructions": "Implementasikan API dan unit test.",
      "passingThreshold": 70,
      "criteria": [
        { "name": "Fungsionalitas", "weight": 50, "minScore": 3 },
        { "name": "Kualitas kode", "weight": 50, "minScore": 3 }
      ]
    }
  ]
}
```
Error khusus: `400 INVALID_WEIGHT_TOTAL` bila ada tahap dengan total bobot bukan `100%` atau bobot `<= 0`.

### `PATCH /api/challenges/:id`
Menerima sebagian/seluruh field tantangan beserta array `stages[]` (tahap lama menyertakan `id`).
Error khusus:
- `409 RUBRIC_LOCKED` jika rubrik atau `passingThreshold` diubah pada tahap yang sudah memiliki penilaian (`rubricLockedAt != null`).
- `409 STAGE_ORDER_LOCKED` jika urutan/jumlah tahap diubah setelah ada kandidat yang melewati tahap.
- `409 STAGE_IN_USE` jika tahap yang sudah memiliki kiriman dihapus.

### `GET /api/challenges/:id` (Khusus Kandidat — Tanpa Skor & Rubrik)
```json
{
  "data": {
    "id": "53e10a2f-7b66-4aea-b0aa-7d26427350fa",
    "title": "Demo Milestone 2 — API Seleksi Karya",
    "targetRole": "Backend Engineer",
    "description": "...",
    "application": {
      "id": "...",
      "status": "BERJALAN",
      "currentStageId": "...",
      "currentStageNumber": 2,
      "totalStages": 3
    },
    "stages": [
      {
        "id": "...",
        "stageNumber": 1,
        "title": "Penyaringan",
        "instructions": "...",
        "progressStatus": "DINILAI",
        "decision": "LOLOS",
        "isLocked": false,
        "submission": { "id": "...", "repositoryUrl": "...", "summary": "...", "submittedAt": "..." },
        "feedback": [
          { "dimension": "Fungsionalitas", "rating": "Baik" },
          { "dimension": "Kualitas kode", "rating": "Cukup" }
        ]
      }
    ]
  }
}
```

### `POST /api/submissions/:id/assessment`
```json
// Request
{
  "scores": [
    { "criterionId": "uuid-1", "score": 5 },
    { "criterionId": "uuid-2", "score": 2 }
  ]
}

// Response 200 OK
{
  "data": {
    "assessment": {
      "id": "...",
      "submissionId": "...",
      "finalScore": 70,
      "passingThreshold": 70,
      "decision": "TIDAK_LOLOS",
      "decisionReason": "Di bawah min. score: Kualitas kode (2 < 3).",
      "scores": [ ... ]
    },
    "application": {
      "id": "...",
      "status": "GUGUR",
      "currentStageId": "..."
    }
  }
}
```

### `POST /api/applications/:id/reactivate`
```json
// Request
{ "reason": "Kesalahan input nilai pada kriteria Kualitas kode." }

// Response 200 OK
{
  "data": {
    "application": { "id": "...", "status": "BERJALAN", "currentStageId": "..." },
    "auditLog": {
      "id": "...",
      "actorType": "RECRUITER",
      "actionType": "APPLICATION_REACTIVATED",
      "fromStatus": "Gugur",
      "toStatus": "Berjalan",
      "reason": "Kesalahan input nilai pada kriteria Kualitas kode.",
      "createdAt": "..."
    }
  }
}
```

### `POST /api/submissions/:id/ai-summary`
```json
// Request
{ "regenerate": false }

// Response 200 OK (Berhasil / Cache)
{
  "data": {
    "status": "AVAILABLE",
    "cached": false,
    "summary": {
      "techStack": ["Next.js", "TypeScript", "PostgreSQL", "Prisma ORM"],
      "claimedFeatures": ["..."],
      "needsVerification": ["..."],
      "generatedAt": "2026-12-26T02:29:29.773Z"
    }
  }
}

// Response 200 OK (Fallback — AI timeout 8 detik / gagal setelah 1x retry)
{
  "data": {
    "status": "UNAVAILABLE",
    "cached": false,
    "message": "AI summary tidak tersedia.",
    "rawSubmission": {
      "repositoryUrl": "https://github.com/hekalrapli/ProofHire",
      "summary": "Karya demo Raka untuk tahap Penyaringan."
    }
  }
}
```
