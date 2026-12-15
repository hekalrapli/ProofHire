import type { CandidateChallengeDetail } from "@/types/candidate";

type MockChallenge = CandidateChallengeDetail & { createdAt: string };

export const MOCK_CHALLENGES: Record<string, MockChallenge> = {
  chl_01: {
    id: "chl_01",
    title: "REST API Layanan Antrean Klinik",
    targetRole: "Backend Engineer (Entry Level)",
    createdAt: "2026-12-14T08:00:00.000Z",
    description:
      "Klinik mitra melayani 400+ pasien per hari dan membutuhkan sistem antrean digital agar pasien dapat memantau nomor antrean secara real-time.",
    stage: {
      id: "stg_01",
      stageNumber: 1,
      title: "Tahap 1",
      instructions:
        "1. Sediakan endpoint REST API daftar antrean, panggil pasien berikutnya, dan cek status.\n2. Gunakan database relasional (PostgreSQL/MySQL) dilengkapi dengan skrip migrasi dan seed.\n3. Sertakan minimal 5 unit test serta file README berisi cara menjalankan secara lokal.",
    },
    application: {
      id: "app_01",
      createdAt: "2026-12-14T09:00:00.000Z",
    },
    submission: null,
  },
  chl_02: {
    id: "chl_02",
    title: "Dashboard Analitik Transaksi UMKM",
    targetRole: "Frontend Engineer (Entry Level)",
    createdAt: "2026-12-13T10:00:00.000Z",
    description:
      "Bangun antarmuka dashboard ringkasan penjualan harian untuk pemilik UMKM dengan visualisasi yang bersih dan responsif.",
    stage: {
      id: "stg_02",
      stageNumber: 1,
      title: "Tahap 1",
      instructions:
        "1. Tampilkan ringkasan omzet, jumlah transaksi, dan produk terlaris.\n2. Sediakan state loading, kosong, dan error yang jelas.\n3. Pastikan tampilan responsif di desktop maupun mobile.",
    },
    application: {
      id: "app_02",
      createdAt: "2026-12-13T11:00:00.000Z",
    },
    submission: {
      id: "sub_02",
      repositoryUrl: "https://github.com/rakapratama/medika-queue-api",
      summary:
        "Dibangun dengan Go (Fiber) dan PostgreSQL berpola clean architecture, dilengkapi validasi input, transaksi antrean aman, serta 8 unit test yang seluruhnya lulus.",
      submittedAt: "2026-12-13T15:30:00.000Z",
    },
  },
  chl_03: {
    id: "chl_03",
    title: "CLI Parser Log Server Terdistribusi",
    targetRole: "Software Engineer (Generalist)",
    createdAt: "2026-12-12T09:00:00.000Z",
    description:
      "Buat utilitas baris perintah untuk mem-parsing dan meringkas file log server berukuran besar menjadi laporan error per jam.",
    stage: {
      id: "stg_03",
      stageNumber: 1,
      title: "Tahap 1",
      instructions:
        "1. Baca file log secara streaming agar hemat memori.\n2. Kelompokkan error berdasarkan status HTTP dan rentang waktu.\n3. Ekspor hasil ringkasan ke format JSON.",
    },
    application: null,
    submission: null,
  },
  chl_04: {
    id: "chl_04",
    title: "Integrasi Webhook Pembayaran QRIS",
    targetRole: "Fullstack Engineer (Entry Level)",
    createdAt: "2026-12-11T09:00:00.000Z",
    description:
      "Buat alur pembayaran QRIS yang memperbarui status transaksi saat menerima notifikasi dari penyedia pembayaran.",
    stage: {
      id: "stg_04",
      stageNumber: 1,
      title: "Tahap 1",
      instructions:
        "1. Buat endpoint untuk menerima notifikasi pembayaran dari penyedia simulasi.\n2. Pastikan notifikasi duplikat tidak memperbarui transaksi dua kali.\n3. Tampilkan status transaksi dan dokumentasikan cara mencoba alurnya secara lokal.",
    },
    application: null,
    submission: null,
  },
};
