# 🎙️ SimpulKata - Platform Transkripsi & Rangkuman AI

<p align="center">
  <img src="https://img.shields.io/badge/Version-1.1.0-0EA5E9?style=for-the-badge" alt="Version 1.1.0" />
  <img src="https://img.shields.io/badge/Vue.js-3.5-4FC08D?style=for-the-badge&logo=vuedotjs&logoColor=white" alt="Vue 3" />
  <img src="https://img.shields.io/badge/Fastify-5.x-000000?style=for-the-badge&logo=fastify&logoColor=white" alt="Fastify 5" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL-15-336791?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="MIT License" />
</p>

> **SimpulKata** adalah platform web modern untuk transkripsi audio rapat, kuliah, dan wawancara menjadi teks lengkap secara otomatis, sekaligus menghasilkan intisari rangkuman terstruktur menggunakan kecerdasan buatan (*Artificial Intelligence*).

---

## 📌 Daftar Isi
- [Latar Belakang & Deskripsi](#-latar-belakang--deskripsi)
- [Fitur Utama](#-fitur-utama)
- [Arsitektur & Tech Stack](#-arsitektur--tech-stack)
- [Struktur Direktori](#-struktur-direktori)
- [Prasyarat Sistem](#-prasyarat-sistem)
- [Panduan Instalasi & Menjalankan](#-panduan-instalasi--menjalankan)
  - [Opsi 1: Menggunakan Docker Compose (Direkomendasikan)](#opsi-1-menggunakan-docker-compose-direkomendasikan)
  - [Opsi 2: Menjalankan Secara Manual (Development Lokal)](#opsi-2-menjalankan-secara-manual-development-lokal)
- [Konfigurasi Environment Variable](#-konfigurasi-environment-variable)
- [Daftar Endpoint API](#-daftar-endpoint-api)
- [Pengujian Perangkat Lunak](#-pengujian-perangkat-lunak)
- [Dokumentasi Rekayasa Perangkat Lunak](#-dokumentasi-rekayasa-perangkat-lunak)
- [Kontributor & Lisensi](#-kontributor--lisensi)

---

## 💡 Latar Belakang & Deskripsi

Dalam kegiatan perkuliahan, rapat kerja, dan wawancara penelitian, pencatatan manual sering kali memakan waktu serta berisiko kehilangan poin-poin penting. **SimpulKata** hadir untuk memecahkan masalah tersebut dengan menggabungkan:
1. **Speech-to-Text (STT)** untuk mengubah rekaman percakapan suara menjadi teks yang akurat.
2. **Large Language Model (LLM)** untuk mengekstraksi dan menyusun ringkasan terstruktur (Topik Utama, Poin-Poin Penting, dan Tindak Lanjut/Rencana Aksi).
3. **Manajemen Kuota Transparan** dengan validasi durasi berkas audio secara lokal di awal sebelum pemanggilan AI agar saldo kuota pengguna terlindungi.

---

## ✨ Fitur Utama

- 🔐 **Autentikasi & Manajemen Akun Aman**:
  - Pendaftaran akun dengan verifikasi **OTP 6-digit** via email ([Resend](https://resend.com/)) beserta proteksi *cooldown* pengiriman ulang.
  - Fitur **Lupa/Reset Kata Sandi**, **Ubah Kata Sandi**, serta **Ubah Profil & Email** (dengan verifikasi OTP ke alamat email baru).
  - Enkripsi password menggunakan **bcrypt** dan autentikasi **JWT + Refresh Token Rotation** berbasis tabel sesi.
- ⏱️ **Sistem Kuota Transparan, Mutasi & Top-Up Midtrans**:
  - Setiap pengguna terverifikasi memperoleh bonus kuota awal sebesar **30 menit** (*1.800 detik*).
  - Pengecekan durasi audio dilakukan di awal secara lokal (`music-metadata`) sebelum memanggil API AI untuk melindungi kuota pengguna.
  - Pemotongan kuota dihitung per detik aktual, lengkap dengan **Riwayat Mutasi Kuota (`CREDIT`/`DEBIT`)** dan isi ulang paket kuota melalui **Midtrans Snap + Webhook SHA-512**.
- 🎙️ **Transkripsi Audio & Chunked Upload hingga 200MB**:
  - Mendukung unggah berkas `.mp3`, `.wav`, dan `.m4a` serta rekaman suara langsung di peramban dengan batas ukuran hingga **200MB** (*chunked upload*).
  - Konversi dan optimalisasi format audio otomatis (*mono 16kHz*) menggunakan `ffmpeg`.
  - Transkripsi otomatis menggunakan model **OpenAI Whisper Large v3**.
- 📝 **Rangkuman Cerdas Terstruktur**:
  - Menghasilkan ringkasan intisari otomatis menggunakan model utama **Google Gemma 4 31B IT** dengan **fallback otomatis ke OpenRouter** (`nvidia/nemotron-3-ultra-550b-a55b:free`).
  - Output tersusun rapi menjadi **Topik Utama**, **Poin-Poin Penting**, dan **Tindak Lanjut**, dirender aman dengan `marked` + `dompurify`.
- 🛡️ **Privasi Data, Retensi Otomatis 7 Hari & Halaman Legal**:
  - Berkas audio sementara otomatis dihapus dari disk server setelah pemrosesan selesai.
  - Data transkrip di database otomatis dibersihkan setelah masa retensi (`TRANSCRIPT_RETENTION_DAYS`, default **7 hari**) via *scheduler* berkala & pembersihan *on-demand*, lengkap dengan *disclaimer* serta hitung mundur sisa waktu di halaman Riwayat & Detail Transkrip.
  - Tersedia halaman publik **Kebijakan Privasi** (`/privasi`), **Ketentuan Layanan** (`/ketentuan`), serta halaman fallback **404**.
- 🛠️ **Panel Administrator & Audit**:
  - Manajemen pengguna (`ACTIVE`/`SUSPENDED`), penyesuaian kuota manual, inspeksi mutasi kuota dengan penyamaran privasi judul transkrip, monitoring **Log Sistem**, serta ringkasan **Transaksi Global** beserta ekspor laporan CSV.
- 🎨 **Antarmuka Modern (Dark Mode)**:
  - Landing Page publik responsif dengan *sticky navbar*, simulasi demo transkrip, alur kerja, katalog paket kuota, dan FAQ.
  - Dashboard SPA Vue Router dengan kontrol riwayat, salin teks ke clipboard, serta unduh transkrip/rangkuman ke `.txt`.

---

## 🛠️ Arsitektur & Tech Stack

### Frontend
- **Framework**: [Vue 3.5](https://vuejs.org/) (Composition API, `<script setup lang="ts">`) + TypeScript
- **Routing**: [Vue Router 4](https://router.vuejs.org/)
- **Build Tool & Web Server**: [Vite 8](https://vitejs.dev/) (build produksi & dev proxy lokal) + [Nginx](https://nginx.org/) (`nginx:alpine` multi-stage runtime & reverse proxy `/api/*` di Docker)
- **Styling**: [Tailwind CSS 3](https://tailwindcss.com/)
- **HTTP Client & Sanitizer**: [Axios](https://axios-http.com/) (JWT Bearer & Refresh Interceptor), [`marked`](https://marked.js.org/), [`dompurify`](https://github.com/cure53/DOMPurify)

### Backend
- **Runtime & Bahasa**: [Node.js](https://nodejs.org/) (v20+) & **TypeScript** (`tsx` / `tsc`)
- **Framework Web**: [Fastify 5](https://fastify.dev/) (`@fastify/cors`, `@fastify/jwt`, `@fastify/multipart`)
- **Audio & Email & Payment**: `music-metadata`, `ffmpeg`, `bcrypt`, `resend`, Integrasi Midtrans Snap & Webhook SHA-512
- **Database Client**: `pg` (Node-Postgres Connection Pool)
- **Testing**: [Vitest](https://vitest.dev/) + `@vitest/coverage-v8`

### Database
- **DBMS**: [PostgreSQL 15](https://www.postgresql.org/)
- **Skema**: Tabel `users`, `user_sessions`, `otp_requests`, `transcripts`, `system_logs`, `orders`, dan `quota_mutations`.

### Layanan Kecerdasan Buatan (AI)
- **Speech-to-Text**: `openai/whisper-large-v3` via Hugging Face Inference API.
- **Summarization (Primary)**: `google/gemma-4-31B-it` via Hugging Face Serverless Chat Completion API.
- **Summarization (Fallback)**: `nvidia/nemotron-3-ultra-550b-a55b:free` via OpenRouter Chat Completion API.

---

## 📁 Struktur Direktori

```text
simpulkata/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Logika endpoint (auth, user, audio, upload, payment, admin)
│   │   ├── models/          # Data Access Object PostgreSQL (user, session, otp, transcript, order, log, quotaMutation)
│   │   ├── routes/          # Definisi rute Fastify (/api/auth, /api/users, /api/process-audio, /api/orders, /api/admin)
│   │   ├── services/        # AI (Whisper, Gemma 4, OpenRouter), email Resend, Midtrans, logging, retention scheduler
│   │   ├── types/           # Deklarasi tipe & interface TypeScript backend
│   │   ├── db.ts            # Pool koneksi PostgreSQL
│   │   └── server.ts        # Entry point Fastify & healthcheck (/health, /api/health)
│   ├── tests/               # 8 suite unit/white-box test Vitest (67 kasus uji)
│   ├── storage/uploads/     # Direktori sementara berkas audio & chunk (otomatis dibersihkan)
│   ├── init.sql             # Skrip inisialisasi skema PostgreSQL
│   ├── Dockerfile           # Dockerfile backend Node/TypeScript
│   ├── package.json
│   └── .env.example         # Template environment variables backend
├── frontend/
│   ├── src/
│   │   ├── components/      # Komponen UI modular (auth, home, dashboard, admin)
│   │   ├── composables/     # Composable Vue (useCurrentUser)
│   │   ├── controllers/     # Controller state & aksi frontend (auth, audio, history, profile)
│   │   ├── models/          # Klien model API per domain (auth, user, audio, payment, admin)
│   │   ├── router/          # Konfigurasi Vue Router (/privasi, /ketentuan, /dashboard, 404 fallback)
│   │   ├── services/        # Instance Axios dengan relative path /api & interceptor token
│   │   ├── types/           # Tipe TypeScript frontend
│   │   ├── utils/           # Helper markdown, countdown retensi, wakeLock, formatters, clipboard
│   │   ├── views/           # Halaman utama, legal, dashboard, riwayat, admin, dan 404
│   │   ├── App.vue          # Root component
│   │   └── main.ts          # Entry point Vue 3
│   ├── Dockerfile           # Multi-stage Dockerfile (Vite build -> Nginx alpine)
│   ├── nginx.conf.template  # Konfigurasi Nginx SPA fallback & reverse proxy /api/*
│   ├── package.json
│   └── vite.config.js       # Konfigurasi Vite + reverse proxy /api (development lokal)
├── referensi/
│   ├── README.md            # Indeks seluruh artefak & dokumen IPPL
│   ├── docs/                # Dokumen Word (.docx) SRS, SDD, Laporan Pengujian, & Excel Test Case
│   ├── dfd/                 # DFD Level 0, Level 1, & Level 2 (Draw.io + 6 PNG 2x DPI)
│   ├── SRS.md               # Software Requirements Specification (UC-01 s/d UC-21)
│   ├── SDD.md               # Software Design Description (SDD)
│   ├── erd.puml             # Diagram Entity Relationship (ERD)
│   ├── activity/            # Activity Diagram Draw.io
│   ├── Sequence/            # Diagram sequence PlantUML alur use-case (SD-01 s/d SD-21)
│   ├── screenshots/         # Tangkapan layar bukti Black-Box Puppeteer
│   └── TESTING_*.md         # Laporan Black-Box & White-Box Testing
├── scripts/
│   └── blackbox/            # Suite uji E2E otomatis Puppeteer (run-blackbox.mjs)
├── CHANGELOG.md             # Catatan rilis versi (v1.0.0 s/d v1.1.0)
├── LICENSE                  # Lisensi MIT
├── docker-compose.yml       # Konfigurasi multi-container Docker
├── .gitignore
└── README.md
```

---

## 💻 Prasyarat Sistem

Sebelum menjalankan aplikasi, pastikan sistem Anda telah terpasang:
- [Docker](https://docs.docker.com/get-docker/) & [Docker Compose](https://docs.docker.com/compose/) *(untuk deployment container)*
- [Node.js](https://nodejs.org/) v20.x atau lebih baru *(jika menjalankan secara manual)*
- [PostgreSQL](https://www.postgresql.org/) v15+ *(jika menjalankan secara manual)*
- [FFmpeg](https://ffmpeg.org/) terpasang di sistem *(jika menjalankan backend secara manual tanpa Docker)*
- **Hugging Face API Token** (Dapat dibuat gratis di [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens))

---

## 🚀 Panduan Instalasi & Menjalankan

### Opsi 1: Menggunakan Docker Compose (Direkomendasikan)

Metode ini akan secara otomatis mengompilasi dan menjalankan database PostgreSQL, backend Fastify, serta frontend Vue dalam satu perintah.

1. **Clone repositori**:
   ```bash
   git clone https://github.com/daedara007/SimpulKata.git
   cd SimpulKata
   ```

2. **Siapkan berkas `.env` untuk backend**:
   ```bash
   cp backend/.env.example backend/.env
   ```
   Buka `backend/.env` dan masukkan token Hugging Face Anda pada variabel `HUGGINGFACE_API_KEY`:
   ```env
   HUGGINGFACE_API_KEY=hf_your_actual_token_here
   ```

3. **Jalankan seluruh container**:
   ```bash
   docker compose up --build -d
   ```

4. **Akses aplikasi**:
   - 🌐 **Frontend Web**: [http://localhost:8080](http://localhost:8080)
   - 🔌 **Backend API**: [http://localhost:3000](http://localhost:3000)
   - 🗄️ **PostgreSQL**: `localhost:5432` (`user: admin`, `password: secretpassword`, `db: simpulkata_db`)

5. **Menghentikan layanan**:
   ```bash
   docker compose down
   ```

---

### Opsi 2: Menjalankan Secara Manual (Development Lokal)

Jika ingin menjalankan aplikasi untuk keperluan pengembangan kode secara lokal tanpa container:

#### 1. Setup Database
Pastikan PostgreSQL aktif, buat database bernama `simpulkata_db`, lalu jalankan skrip inisialisasi:
```bash
psql -U postgres -d simpulkata_db -f backend/init.sql
```

#### 2. Jalankan Backend
```bash
cd backend
cp .env.example .env
# Edit konfigurasi DB_URL dan HUGGINGFACE_API_KEY di file .env

npm install
npm run dev
# Backend akan berjalan di http://localhost:3000
```

#### 3. Jalankan Frontend
Buka terminal baru:
```bash
cd frontend
npm install
npm run dev
# Frontend akan berjalan di http://localhost:8080
```

---

## ⚙️ Konfigurasi Environment Variable

Konfigurasi backend disimpan di berkas `backend/.env`. Variabel yang tersedia:

| Variabel | Deskripsi | Default / Contoh |
|---|---|---|
| `PORT` | Port server backend Fastify | `3000` |
| `NODE_ENV` | Mode lingkungan | `development` / `production` |
| `DB_URL` | URI koneksi PostgreSQL | `postgres://admin:secretpassword@localhost:5432/simpulkata_db` |
| `HUGGINGFACE_API_KEY` | Token API utama Hugging Face | `your_huggingface_api_token_here` |
| `HF_WHISPER_MODEL` | Model Speech-to-Text | `openai/whisper-large-v3` |
| `HF_SUMMARY_MODEL` | Model LLM Summarization utama | `google/gemma-4-31B-it` |
| `OPENROUTER_API_KEY` | Token API OpenRouter (fallback opsional) | `your_openrouter_api_key_here` |
| `OPENROUTER_SUMMARY_MODEL` | Model LLM cadangan via OpenRouter | `nvidia/nemotron-3-ultra-550b-a55b:free` |
| `JWT_SECRET` | Secret key penandatanganan token JWT | `your_jwt_secret_key_change_in_production` |
| `MAX_UPLOAD_SIZE_MB` | Batas ukuran unggah audio (MB) | `200` |
| `UPLOAD_DIR` | Folder penyimpanan sementara berkas upload | `storage/uploads` |
| `TRANSCRIPT_RETENTION_DAYS` | Masa retensi transkrip otomatis dalam hari (`0` = nonaktif) | `7` |
| `RESEND_API_KEY` | API key layanan email OTP Resend | `your_resend_api_key_here` |
| `EMAIL_FROM` | Alamat pengirim email OTP | `SimpulKata <onboarding@resend.dev>` |
| `MIDTRANS_SERVER_KEY` | Server Key Midtrans Sandbox/Production | `SB-Mid-server-...` |
| `MIDTRANS_CLIENT_KEY` | Client Key Midtrans Sandbox/Production | `SB-Mid-client-...` |
| `MIDTRANS_IS_PRODUCTION` | Mode gateway pembayaran Midtrans | `false` |

---

## 📡 Daftar Endpoint API

Semua rute API utama diawali dengan `/api` (kecuali root healthcheck). Endpoint bertanda *(Protected)* wajib menyertakan header `Authorization: Bearer <token_jwt>`, dan endpoint *(Admin)* khusus untuk pengguna dengan peran `admin`.

### 1. Health & Sistem
- **`GET /health`** & **`GET /api/health`**
  - Mengecek status server Fastify, lingkungan aktif, versi layanan (`1.1.0`), serta konfigurasi `retentionDays`.
- **`GET /health/db`**
  - Mengecek status koneksi ke database PostgreSQL.

### 2. Autentikasi (`/api/auth`)
- **`POST /api/auth/register`**
  - Mendaftarkan akun baru (status `PENDING`) dan mengirim kode OTP 6-digit ke email.
- **`POST /api/auth/verify-otp`**
  - Memverifikasi kode OTP, mengaktifkan akun (`ACTIVE`) dengan bonus kuota awal 30 menit, dan mengembalikan token login.
- **`POST /api/auth/resend-otp`**
  - Mengirim ulang kode OTP baru (dilengkapi proteksi *cooldown* 60 detik).
- **`POST /api/auth/forgot-password`**
  - Mengirim kode OTP pemulihan kata sandi ke email pengguna.
- **`POST /api/auth/reset-password`**
  - Memverifikasi OTP pemulihan dan menyetel kata sandi baru.
- **`POST /api/auth/login`**
  - Verifikasi email dan kata sandi, memeriksa status akun, dan mengembalikan Access Token JWT serta Refresh Token.
- **`POST /api/auth/refresh`**
  - Memperbarui Access Token menggunakan Refresh Token (*Refresh Token Rotation*).
- **`POST /api/auth/logout`**
  - Mencabut sesi Refresh Token dari database.
- **`GET /api/auth/me`** *(Protected)*
  - Mengambil data profil dan sisa saldo kuota terkini pengguna yang sedang login.

### 3. Profil & Mutasi Kuota Pengguna (`/api/users`)
- **`GET /api/users/profile`** *(Protected)*
  - Mengambil data profil lengkap pengguna aktif.
- **`PUT /api/users/profile`** *(Protected)*
  - Memperbarui nama, avatar, dan memicu verifikasi OTP untuk perubahan email (memerlukan konfirmasi kata sandi saat ini).
- **`POST /api/users/verify-email-change`** *(Protected)*
  - Memverifikasi kode OTP 6-digit untuk meresmikan alamat email baru.
- **`PUT /api/users/change-password`** *(Protected)*
  - Mengubah kata sandi dengan validasi kata sandi saat ini dan mencabut seluruh sesi aktif.
- **`GET /api/users/quota-mutations`** *(Protected)*
  - Mengambil riwayat mutasi keluar-masuk saldo kuota pengguna (filter: `ALL`, `CREDIT`, `DEBIT`, & paginasi).

### 4. Audio, Chunked Upload & Transkrip (`/api`)
- **`POST /api/process-audio`** *(Protected)*
  - Mengunggah berkas audio (`multipart/form-data`, field: `audio`), memeriksa durasi lokal, memvalidasi kuota, memproses transkripsi STT & rangkuman AI, dan memotong saldo kuota.
- **`POST /api/upload/init`** *(Protected)*
  - Menginisiasi sesi *chunked upload* untuk berkas audio besar (hingga 200MB) dan validasi kuota awal.
- **`POST /api/upload/chunk`** *(Protected)*
  - Mengunggah kepingan (*chunk*) berkas audio secara bertahap.
- **`POST /api/upload/complete`** *(Protected)*
  - Menggabungkan seluruh kepingan berkas, memvalidasi durasi & kuota secara atomik, dan memulai pemrosesan AI di latar belakang.
- **`POST /api/upload/abort`** *(Protected)*
  - Membatalkan sesi upload dan membersihkan kepingan sementara di server.
- **`GET /api/transcripts/:id`** *(Protected)*
  - Mengambil detail dan status pemrosesan satu data transkrip milik pengguna.
- **`GET /api/history`** *(Protected)*
  - Mengambil daftar riwayat transkrip milik pengguna (`page`, `limit`, `search`, `status`).
- **`DELETE /api/history/:id`** *(Protected)*
  - Menghapus satu item riwayat transkrip milik pengguna.

### 5. Paket Kuota, Checkout & Pembayaran Midtrans (`/api/orders` & `/api/webhook`)
- **`GET /api/orders/packages`**
  - Mengambil daftar katalog paket kuota resmi yang tersedia.
- **`POST /api/orders/checkout`** *(Protected)*
  - Menginisiasi transaksi pesanan baru dan membuat Snap Token Midtrans.
- **`GET /api/orders/my-orders`** *(Protected)*
  - Mengambil riwayat transaksi pembelian kuota milik pengguna aktif.
- **`GET /api/orders/:orderNumber`** *(Protected)*
  - Mengambil detail status pesanan berdasarkan nomor order.
- **`POST /api/orders/:orderNumber/sync`** *(Protected)*
  - Menyinkronkan status pesanan *pending* langsung dengan Midtrans API (termasuk deteksi kedaluwarsa & penambahan kuota otomatis jika sudah terbayar).
- **`POST /api/orders/:orderNumber/simulate-pay`** *(Protected)*
  - Simulator pembayaran sukses instan untuk keperluan pengujian sandbox.
- **`POST /api/orders/webhook`** & **`POST /api/webhook/payment`**
  - Endpoint webhook resmi Midtrans untuk verifikasi signature SHA-512 dan pembaruan saldo kuota secara atomik.

### 6. Panel Administrator (`/api/admin`)
- **`GET /api/admin/logs`** *(Admin)*
  - Mengambil riwayat log sistem dengan filter level (`ERROR`, `WARN`, `INFO`), sumber modul (`AUTH`, `AI_SERVICE`, `AUDIO_UPLOAD`, `SYSTEM`, `USER`, `DATABASE`, `PAYMENT`), pencarian, dan paginasi.
- **`GET /api/admin/logs/export`** *(Admin)*
  - Mengunduh laporan log sistem dalam format `.csv`.
- **`GET /api/admin/users`** *(Admin)*
  - Mengambil daftar seluruh pengguna terdaftar beserta statistik ringkasan, filter status, pencarian, dan paginasi.
- **`GET /api/admin/users/export`** *(Admin)*
  - Mengunduh daftar pengguna terdaftar dalam format `.csv`.
- **`GET /api/admin/users/:userId/quota-mutations`** *(Admin)*
  - Mengambil riwayat mutasi kuota milik pengguna tertentu dengan keterangan transkrip yang disamarkan demi menjaga privasi.
- **`POST /api/admin/users/:userId/quota`** *(Admin)*
  - Menambahkan saldo kuota manual langsung ke akun pengguna (`MANUAL_ADJUSTMENT`).
- **`PATCH /api/admin/users/:userId/status`** *(Admin)*
  - Menangguhkan (`SUSPENDED`) atau mengaktifkan kembali (`ACTIVE`) akun pengguna beserta pencabutan sesi aktifnya.
- **`GET /api/admin/transactions`** *(Admin)*
  - Mengambil daftar seluruh transaksi pembayaran global dan ringkasan total pendapatan (*revenue stats*).
- **`GET /api/admin/transactions/export`** *(Admin)*
  - Mengunduh laporan transaksi pembayaran global dalam format `.csv`.

---

## 🧪 Pengujian Perangkat Lunak

Proyek ini dilengkapi pengujian White-Box (unit & branch coverage) dan Black-Box (E2E peramban):

```bash
# 1. White-Box Unit Test Backend (8 suite, 67 kasus uji)
cd backend && npm test

# 2. White-Box Test dengan V8 Code Coverage
cd backend && npm run test:coverage

# 3. Black-Box E2E Puppeteer (memerlukan aplikasi berjalan di http://localhost:8080)
cd scripts/blackbox && node run-blackbox.mjs
```

---

## 📖 Dokumentasi Rekayasa Perangkat Lunak

Dokumentasi lengkap pengembangan sistem ini tersedia di dalam direktori [`referensi/`](referensi/):
- **SRS (Software Requirements Specification)**: [`referensi/SRS.md`](referensi/SRS.md) — Mencakup kebutuhan fungsional (`UC-01` s/d `UC-21`), non-fungsional (`NFR-01` s/d `NFR-09`), dan use case diagram.
- **SDD (Software Design Description)**: [`referensi/SDD.md`](referensi/SDD.md) — Desain arsitektur perangkat lunak, diagram kelas, dan rancangan antarmuka.
- **Sequence Diagrams**: [`referensi/Sequence/`](referensi/Sequence/) — 21 diagram sekuens alur kerja sistem dalam format PlantUML (`SD-01` s/d `SD-21`).
- **Entity Relationship Diagram (ERD)**: [`referensi/erd.puml`](referensi/erd.puml).
- **Dokumen & Laporan Pengujian**: [`referensi/README.md`](referensi/README.md).

---

## 👤 Kontributor & Lisensi

Proyek ini dikembangkan oleh:
- **Nama**: Kevin Jonathan Wijaya
- **NIM**: 11241040
- **Mata Kuliah**: Implementasi dan Pengujian Perangkat Lunak (IPPL)

Didistribusikan di bawah lisensi [MIT](LICENSE). Silakan gunakan dan kembangkan sesuai kebutuhan.
