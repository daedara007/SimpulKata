# 🤖 AGENTS.md - SimpulKata Project Context & Agent Guidelines

> **Catatan untuk AI Agent**: Berkas ini adalah *Single Source of Truth* mengenai arsitektur, konvensi teknis, dan aturan bisnis pada repositori **SimpulKata**. Setiap agen yang bekerja pada repositori ini wajib membaca dan mematuhi panduan di bawah ini sebelum mengusulkan atau melakukan perubahan kode.

---

## 1. Ikhtisar Proyek (*Project Overview*)

- **Nama Proyek**: SimpulKata
- **Deskripsi**: Platform web cerdas untuk mentranskripsikan rekaman percakapan suara (rapat, kuliah, wawancara) menjadi teks lengkap (*Speech-to-Text*), sekaligus menghasilkan intisari rangkuman terstruktur otomatis menggunakan *Large Language Model* (LLM).
- **Konteks Akademik**: Mata Kuliah **Implementasi dan Pengujian Perangkat Lunak (IPPL)**
- **Pengembang Utama**: Kevin Jonathan Wijaya (NIM: 11241040)
- **Repositori Git**: `https://github.com/daedara007/SimpulKata.git` (Branch: `main`)
- **Dokumentasi Formal**:
  - `referensi/SRS.md`: *Software Requirements Specification* (UC-01 s/d UC-18).
  - `referensi/SDD.md`: *Software Design Description*.
  - `referensi/Sequence/`: Diagram sekuens PlantUML (SD-01 s/d SD-18).
  - `referensi/erd.puml`: Diagram Relasi Entitas database.
  - `CHANGELOG.md`: Catatan rilis dan riwayat perbaikan berkala.

---

## 2. Arsitektur Sistem & Tech Stack

```
[ Frontend (Vue 3 Static Bundle via Nginx) ] :8080
       │ (Request relatif: /api/*)
       ▼
[ Nginx Reverse Proxy (Docker) / Vite Dev Proxy (Lokal) ] ───► Meneruskan ke backend internal
       │
       ▼
[ Backend (Fastify 5) ] :3000
       ├── Auth (JWT + Bcrypt + Refresh Token Rotation)
       ├── Audio Controller (Local duration pre-check via music-metadata)
       ├── Retention Service (Hapus otomatis transkrip > 7 hari)
       ├── AI Service (Hugging Face: Whisper & Gemma 4 + OpenRouter Fallback)
       └── Database Pool (pg)
              │
              ▼
[ Database (PostgreSQL 15) ] :5432
```

### 2.1. Frontend
- **Framework & Bahasa**: Vue 3 (Composition API, `<script setup lang="ts">`), TypeScript 5+.
- **Styling**: Tailwind CSS 3 (Dark Mode glassmorphism, responsif).
- **Routing**: Single Page Application (SPA) berbasis reactive state di `frontend/src/App.vue` (`currentView`: `'home'`, `'auth'`, `'dashboard'`) disinkronkan dengan URL hash.
- **HTTP Client**: Axios dengan global request interceptor (otomatis memasang header `Authorization: Bearer <token>` dari `localStorage['simpulkata_token']`) dan response interceptor (menangani 401 Unauthorized secara terpusat).
- **Markdown Parsing**: Library `marked` untuk merender rangkuman AI secara rapi menjadi elemen HTML semantik tanpa teks mentah berbintang (`**`).

### 2.2. Backend
- **Runtime**: Node.js (v20+ / Node 24).
- **Bahasa & Tooling**: TypeScript 5+ (Strict mode), `tsx` untuk runtime development watch (`npm run dev`), `tsc` untuk kompilasi production build ke `dist/` (`npm run build`).
- **Framework Web**: Fastify 5 (dengan logger `pino-pretty`).
- **Plugins**:
  - `@fastify/cors`: Pengaturan CORS origin.
  - `@fastify/multipart`: Menerima unggahan audio (limit: 200MB, field: `'audio'`).
  - `@fastify/jwt`: Verifikasi dan pembuatan token sesi JWT beserta TypeScript module augmentation.
- **Pemrosesan Audio Lokal**:
  - `music-metadata`: Ekstraksi durasi audio langsung dari buffer/file lokal sebelum memanggil AI.
  - `ffmpeg`: Konversi format audio (.wav/.m4a ke mono mp3 16kHz) jika diperlukan.
- **Database Client**: `pg` (Pool query ke PostgreSQL dengan typed DAO model).

### 2.3. Model Kecerdasan Buatan (AI)
- **Speech-to-Text (STT)**: `openai/whisper-large-v3` via Hugging Face Inference API. Whisper menghasilkan teks transkripsi kontinu tuturan alami (tanpa *speaker diarization*).
- **Summarizer (LLM)**:
  - **Primary**: `google/gemma-4-31B-it` via Hugging Face Serverless Chat Completion API.
  - **Fallback**: `nvidia/nemotron-3-ultra-550b-a55b:free` via OpenRouter Chat Completion API (otomatis aktif jika layanan utama terkendala).

---

## 3. Aturan & Konvensi Penting (*Critical Rules for Agents*)

### ⚠️ 1. Jangan Gunakan URL Absolut di Frontend (Reverse Proxy Invariant)
- **ATURAN MUTLAK**: Seluruh panggilan API Axios di frontend **WAJIB** menggunakan *relative path* (contoh: `/api/auth/login`, `/api/process-audio`, `/api/history`).
- **ALASAN**: Di Docker produksi, Nginx (`frontend/nginx.conf.template` via `frontend/Dockerfile` multi-stage) meneruskan `/api/*` ke `BACKEND_URL=http://backend:3000`, sedangkan di development lokal Vite (`frontend/vite.config.js`) meneruskan `/api` ke `http://localhost:3000`. Menggunakan URL absolut `http://localhost:3000` akan memicu *Mixed Content Error* dan kegagalan jaringan saat aplikasi diakses melalui Cloudflare Tunnel (HTTPS) atau jaringan LAN.

### ⚠️ 2. Pre-Check Durasi Lokal Sebelum Pemanggilan AI (Quota Protection)
- Durasi audio **WAJIB** diekstrak secara lokal terlebih dahulu menggunakan `aiService.getAudioDuration(filePath)` di `audioController.js`.
- Jika saldo kuota pengguna (`user.balance`) lebih kecil dari durasi audio, proses **HARUS LANGSUNG DIBATALKAN** dengan status `402 Insufficient Quota` dan berkas fisik sementara langsung dihapus. Hal ini mencegah konsumsi kuota API AI dan melindungi saldo pengguna dari pemotongan berkas yang tidak cukup kuota.

### ⚠️ 3. Siklus Hidup Berkas Audio Sementara (*Temporary File Cleanup*)
- Berkas audio yang diunggah disimpan sementara di `backend/storage/uploads/`.
- Setelah pemrosesan selesai (baik berstatus sukses maupun gagal), berkas fisik di disk **WAJIB DIHAPUS** menggunakan helper `safeUnlink()`. Jangan biarkan berkas audio tersimpan permanen di disk server demi keamanan privasi pengguna dan efisiensi penyimpanan.

### ⚠️ 4. Format Output Rangkuman & Sanitasi Teks
- Rangkuman LLM harus diformat terstruktur: **Topik Utama**, **Poin-Poin Penting**, dan **Tindak Lanjut / Kesimpulan**.
- Model LLM sering kali menambahkan basa-basi pembuka (misal: *"Berikut adalah rangkuman dari transkripsi rapat/kuliah tersebut:"*). Backend dan Frontend memiliki regex pembersih untuk membuang kalimat pengantar ini.
- Teks rangkuman di frontend **harus selalu dirender menggunakan Markdown parser (`marked`)** dan diberi styling `.summary-markdown` agar tidak menampilkan sintaks mentah seperti `**Judul:**`.

### ⚠️ 5. Antarmuka Pengguna & Jargon Teknis
- **Jangan tampilkan jargon internal** kepada pengguna akhir di UI (misalnya: nama model teknis `Whisper large-v3`, `Llama-3.1-8B`, kode use-case `SRS UC-11 • SD-11`, atau id transkrip mentah UUID).
- Tampilkan istilah yang ramah dan profesional, misalnya: *"Sistem sedang mentranskripsikan audio..."*, *"Kuota terpakai: X menit"*.
- Status paket berbayar (*Edukasi Pro* dan *Enterprise*) saat ini adalah **placeholder / Segera Hadir** dengan tombol dinonaktifkan, sedangkan paket *Starter Free* (30 menit gratis) aktif.

---

## 4. Basis Data & Skema Kunci

Database: PostgreSQL 15 (`simpulkata_db`). Skrip inisialisasi: `backend/init.sql`.

### Tabel `users`
| Kolom | Tipe | Deskripsi |
|---|---|---|
| `id` | UUID (PK) | Identifier unik pengguna (`uuid_generate_v4()`) |
| `name` | VARCHAR(255) | Nama lengkap pengguna |
| `email` | VARCHAR(255) | Email unik pengguna (case-insensitive login) |
| `password_hash` | VARCHAR(255) | Hash kata sandi menggunakan bcrypt (10 rounds) |
| `balance` | INTEGER | Saldo kuota dalam hitungan **detik** (Default: 1.800 detik / 30 menit) |
| `role` | VARCHAR(50) | Peran pengguna (`'user'` atau `'admin'`) |
| `status` | VARCHAR(20) | Status akun (`'PENDING'`, `'ACTIVE'`, `'SUSPENDED'`) |
| `avatar_url` | VARCHAR(500) | URL foto avatar profil atau preset avatar pengguna |
| `created_at` / `updated_at` | TIMESTAMP | Waktu pembuatan & pembaruan record |

### Tabel `otp_requests`
| Kolom | Tipe | Deskripsi |
|---|---|---|
| `id` | UUID (PK) | Identifier unik permintaan OTP |
| `user_id` | UUID (FK -> users.id) | Pemilik OTP (CASCADE on delete) |
| `otp_code` | VARCHAR(6) | Kode OTP 6-digit numerik |
| `context` | VARCHAR(50) | Konteks OTP (Default: `'registration'`) |
| `target_email` | VARCHAR(255) | Email tujuan OTP (khusus konteks `'email_change'`) |
| `expires_at` | TIMESTAMP | Waktu kedaluwarsa OTP (5 menit dari dibuat) |
| `is_used` | BOOLEAN | Status apakah kode telah digunakan |
| `created_at` | TIMESTAMP | Waktu penerbitan OTP |

### Tabel `transcripts`
| Kolom | Tipe | Deskripsi |
|---|---|---|
| `id` | UUID (PK) | Identifier unik transkrip |
| `user_id` | UUID (FK -> users.id) | Pemilik data transkrip (CASCADE on delete) |
| `original_file_name` | VARCHAR(255) | Nama asli berkas audio yang diunggah |
| `file_path` | VARCHAR(500) | Path berkas (bersifat sementara saat diproses) |
| `status` | VARCHAR(50) | `'processing'`, `'completed'`, `'failed'` |
| `raw_text` | TEXT | Hasil teks transkripsi mentah dari Whisper |
| `summary_text` | TEXT | Hasil rangkuman intisari dari Llama 3.1 |
| `duration_seconds` | INTEGER | Durasi audio aktual dalam detik |
| `tokens_used` | INTEGER | Estimasi token LLM yang digunakan |
| `created_at` / `updated_at` | TIMESTAMP | Waktu pembuatan & pembaruan |

### Tabel `system_logs`
| Kolom | Tipe | Deskripsi |
|---|---|---|
| `id` | UUID (PK) | Identifier unik entri log (`gen_random_uuid()`) |
| `level` | VARCHAR(20) | Tingkat keparahan: `'INFO'`, `'WARN'`, `'ERROR'` |
| `source` | VARCHAR(100) | Sumber modul (`'AUTH'`, `'AI_SERVICE'`, `'AUDIO_UPLOAD'`, `'SYSTEM'`, `'DATABASE'`, `'PAYMENT'`) |
| `message` | TEXT | Deskripsi peristiwa atau detail teknis galat sistem |
| `created_at` | TIMESTAMP | Waktu pencatatan log (Default: `NOW()`) |

### Tabel `orders`
| Kolom | Tipe | Deskripsi |
|---|---|---|
| `id` | UUID (PK) | Identifier unik pesanan (`gen_random_uuid()`) |
| `user_id` | UUID (FK -> users.id) | Pemilik pesanan (CASCADE on delete) |
| `order_number` | VARCHAR(100) | Nomor referensi order unik (misal: `ORD-...`) |
| `package_id` | VARCHAR(50) | ID paket kuota (`'starter_200'`, `'pro_450'`, `'enterprise_1200'`) |
| `package_name` | VARCHAR(100) | Nama paket kuota |
| `package_minutes` | INTEGER | Durasi kuota dalam hitungan menit |
| `amount` | DECIMAL(12,2) | Nominal harga dalam Rupiah |
| `status` | VARCHAR(50) | Status: `'pending'`, `'completed'`, `'failed'`, `'cancelled'` |
| `payment_url` | VARCHAR(500) | URL sesi pembayaran / Midtrans Snap redirect |
| `snap_token` | VARCHAR(255) | Token transaksi Snap Midtrans |
| `payment_type` | VARCHAR(50) | Tipe metode pembayaran gateway (qris, va, cc) |
| `webhook_processed` | BOOLEAN | Status pemrosesan notifikasi webhook |
| `created_at` / `updated_at` | TIMESTAMP | Waktu pembuatan & pembaruan |

### Tabel `quota_mutations`
| Kolom | Tipe | Deskripsi |
|---|---|---|
| `id` | UUID (PK) | Identifier unik mutasi (`gen_random_uuid()`) |
| `user_id` | UUID (FK -> users.id) | Pemilik mutasi (CASCADE on delete) |
| `type` | VARCHAR(10) | Jenis mutasi: `'CREDIT'` (kuota masuk) atau `'DEBIT'` (kuota keluar) |
| `amount_seconds` | INTEGER | Jumlah detik kuota yang bertambah atau berkurang |
| `balance_before` | INTEGER | Saldo kuota dalam detik sebelum mutasi |
| `balance_after` | INTEGER | Saldo kuota dalam detik sesudah mutasi |
| `description` | TEXT | Keterangan aktivitas mutasi manusiawi |
| `reference_type` | VARCHAR(30) | Tipe referensi: `'TOPUP'`, `'TRANSCRIPTION'`, `'REGISTRATION'`, `'REFUND'` |
| `reference_id` | VARCHAR(100) | ID referensi pesanan, transkrip, atau registrasi |
| `created_at` | TIMESTAMP | Waktu pencatatan mutasi (Default: `NOW()`) |

---

## 5. Daftar Endpoint API

| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `POST` | `/api/auth/register` | Publik | Mendaftarkan akun baru (status PENDING) & mengirim kode OTP 6-digit |
| `POST` | `/api/auth/verify-otp` | Publik | Verifikasi kode OTP, aktivasi akun (ACTIVE), & auto-login |
| `POST` | `/api/auth/resend-otp` | Publik | Mengirim ulang kode OTP baru (dengan proteksi cooldown 60 detik) |
| `POST` | `/api/auth/forgot-password` | Publik | Meminta kode OTP pemulihan kata sandi melalui email (SRS UC-03 & SD-03) |
| `POST` | `/api/auth/reset-password` | Publik | Memverifikasi OTP dan menyetel kata sandi baru (SRS UC-03 & SD-03) |
| `POST` | `/api/auth/login` | Publik | Verifikasi login & mengembalikan token JWT |
| `POST` | `/api/auth/refresh` | Publik | Memperbarui access token dengan refresh token (RTR) |
| `POST` | `/api/auth/logout` | Protected (JWT) | Menghapus sesi refresh token dari database |
| `GET` | `/api/auth/me` | Protected (JWT) | Mengambil data profil dan saldo kuota terkini |
| `GET` | `/api/users/profile` | Protected (JWT) | Mengambil data profil lengkap pengguna (SRS UC-04 & SD-04) |
| `PUT` | `/api/users/profile` | Protected (JWT) | Memperbarui nama, avatar, & trigger OTP email baru dengan konfirmasi password saat ini (SRS UC-04 & SD-04) |
| `POST` | `/api/users/verify-email-change` | Protected (JWT) | Memverifikasi OTP 6-digit untuk meresmikan alamat email baru (SRS UC-04 & SD-04) |
| `PUT` | `/api/users/change-password` | Protected (JWT) | Mengubah kata sandi pengguna dengan validasi sandi saat ini & revoke seluruh sesi aktif (SRS UC-05 & SD-05) |
| `GET` | `/api/users/quota-mutations` | Protected (JWT) | Mengambil riwayat mutasi saldo kuota masuk/keluar pengguna (Milestone v1.0.0-beta) |
| `POST` | `/api/process-audio` | Protected (JWT) | Mengunggah audio, validasi kuota, transkripsi & rangkuman |
| `GET` | `/api/history` | Protected (JWT) | Mengambil arsip riwayat pengguna (pagination & filter) |
| `GET` | `/api/orders/packages` | Publik | Mengambil daftar paket kuota resmi yang tersedia (SRS UC-13) |
| `POST` | `/api/orders/checkout` | Protected (JWT) | Inisiasi transaksi checkout pesanan baru & pembuatan Snap Token (SRS UC-13 & SD-13) |
| `GET` | `/api/orders/my-orders` | Protected (JWT) | Mengambil riwayat transaksi pembelian kuota milik pengguna aktif (SRS UC-18 & SD-18) |
| `GET` | `/api/orders/:orderNumber` | Protected (JWT) | Mengambil detail status pesanan terkini |
| `POST` | `/api/webhook/payment` | Publik | Menerima webhook resmi Midtrans, verifikasi signature SHA-512 & pembaruan saldo atomik (SRS UC-14, SD-14, SDD TC-04, TC-08) |
| `POST` | `/api/orders/:orderNumber/simulate-pay` | Protected (JWT) | Simulator pembayaran sukses instan untuk pengujian & demo sandbox |
| `GET` | `/api/admin/logs` | Admin (JWT) | Mengambil riwayat log sistem dengan filter level/sumber & paginasi (SRS UC-15 & SD-15) |
| `GET` | `/api/admin/logs/export` | Admin (JWT) | Mengunduh berkas laporan log sistem format CSV (SRS UC-15 & SD-15) |
| `GET` | `/api/admin/users` | Admin (JWT) | Mengambil daftar seluruh pengguna dengan filter status/pencarian & paginasi (SRS UC-16 & SD-16) |
| `GET` | `/api/admin/users/export` | Admin (JWT) | Mengunduh berkas daftar pengguna format CSV (SRS UC-16 & SD-16) |
| `GET` | `/api/admin/users/:userId/quota-mutations` | Admin (JWT) | Mengambil riwayat mutasi kuota per pengguna dengan keterangan tersanitasi privasi |
| `POST` | `/api/admin/users/:userId/quota` | Admin (JWT) | Menambahkan saldo kuota manual langsung ke pengguna (`MANUAL_ADJUSTMENT`) |
| `PATCH` | `/api/admin/users/:userId/status` | Admin (JWT) | Menangguhkan (`SUSPENDED`) atau mengaktifkan kembali (`ACTIVE`) akun pengguna |
| `GET` | `/api/admin/transactions` | Admin (JWT) | Mengambil daftar transaksi pembayaran global & widget total revenue (SRS UC-17, SD-17, SDD TC-05) |
| `GET` | `/api/admin/transactions/export` | Admin (JWT) | Mengunduh berkas laporan transaksi pembayaran global format CSV (SRS UC-17 & SD-17) |
| `GET` | `/health` / `/api/health` | Publik | Healthcheck server Fastify |
| `GET` | `/health/db` | Publik | Healthcheck koneksi PostgreSQL |

---

## 6. Operasional & Perintah Kerja

### Menjalankan Lingkungan Docker
```bash
# Menjalankan seluruh layanan (db, backend, frontend) di latar belakang
docker compose up -d

# Melakukan rebuild kontainer setelah perubahan dependensi atau konfigurasi
docker compose up -d --build

# Melihat status kontainer
docker compose ps

# Memeriksa log layanan backend
docker compose logs -f backend
```

### Akses Database via Docker
```bash
docker compose exec db psql -U admin -d simpulkata_db -P pager=off
```

### Menjalankan Manual (Tanpa Docker)
```bash
# Terminal 1: Backend
cd backend && npm run dev    # Berjalan di port 3000

# Terminal 2: Frontend
cd frontend && npm run dev   # Berjalan di port 8080
```

---

## 7. Riwayat Pembaruan Terakhir (*Recent Changelog Highlights*)

- **Commit `48c95db` (Vite Reverse Proxy & Relative URLs)**:
  - Mengatasi masalah *Network Error* saat aplikasi diakses melalui Cloudflare Tunnel (HTTPS) / LAN.
  - Memasang reverse proxy pada `frontend/vite.config.js` (`/api` diteruskan ke `BACKEND_URL`).
  - Mengubah seluruh endpoint Axios di `Auth.vue` dan `Dashboard.vue` menjadi *relative path*.
- **Commit `872cdc5` (Perbaikan Tampilan Rangkuman & Sanitasi Markdown)**:
  - Mengintegrasikan library `marked` pada `Dashboard.vue` untuk mengonversi Markdown menjadi HTML rapi.
  - Menghapus tampilan teks mentah berbintang (`**Judul:**`).
  - Membersihkan otomatis kalimat basa-basi pengantar LLM (*"Berikut adalah rangkuman..."*).
- **Commit `4ea4a64`**: Menambahkan berkas `CHANGELOG.md` untuk mencatat riwayat pembaruan rilis.
- **Commit `4f53784`**: Menambahkan `README.md` dan `backend/.env.example`.
