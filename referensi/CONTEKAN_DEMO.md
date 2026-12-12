# Contekan Demo & Bedah Teknis — SimpulKata (`v1.0.2`)

---

## 1. Peta Lokasi Kode (`Ctrl + P` di VS Code)

### A. Frontend (`frontend/src/`) — Pola MVC + Services
Alur umum: `router/` → `views/` & `components/` → `controllers/` → `models/` → `services/apiClient.ts` → Backend

| Folder / File | Fungsi Utama |
|---|---|
| `types/` (`auth.ts`, `audio.ts`) | Kontrak tipe data TypeScript (`interface` / `type`), tanpa logika |
| `services/apiClient.ts` | Axios instance terpusat: pasang `Authorization: Bearer <token>` otomatis & handle `401` (auto-refresh `/api/auth/refresh`) |
| `models/` (`authModel.ts`, `userModel.ts`, `audioModel.ts`, `paymentModel.ts`, `adminModel.ts`) | Pemanggil endpoint API per fitur/domain menggunakan `apiClient` |
| `controllers/` (`authController.ts`, `audioController.ts`, `historyController.ts`, `useProfileController.ts`) | State reaktif (`loading`, `error`, validasi client) & orkestrasi alur UI |
| `views/` & `components/` | `views/` = halaman penuh per route; `components/` = komponen reusable (`AudioUploadCard.vue`, `TopUpModal.vue`, `DashboardNavbar.vue`) |
| `router/index.ts` | Pemetaan URL SPA & route guard (`beforeEach` cek login & role `admin`) |
| `utils/` (`formatters.ts`, `markdown.ts`, `clipboard.ts`, `wakeLock.ts`) | Helper murni (format durasi, `marked` + `DOMPurify`, copy teks, Screen Wake Lock) |
| `vite.config.js` | Reverse proxy `/api/*` → `http://backend:3000` (mencegah *Mixed Content Error* saat akses HTTPS) |

### B. Backend (`backend/src/`) — Layered MVC + Services
Alur umum: `server.ts` → `routes/` (guard JWT & `SUSPENDED`) → `controllers/` → `services/` & `models/` (SQL via `db.ts`) → PostgreSQL 15

| Fitur / Alur | File Kunci (`Ctrl + P`) |
|---|---|
| Entry Point, Guard JWT & Cleanup | `server.ts` (`fastify.authenticate` cek JWT + blokir `SUSPENDED`; `NODE_ENV=production` sanitasi error 500; startup cleanup `expireStalePendingOrders(24)`) |
| Koneksi Database & Skema | `db.ts`, `backend/init.sql` (7 tabel: `users`, `user_sessions`, `otp_requests`, `transcripts`, `orders`, `quota_mutations`, `system_logs`) |
| Registrasi, OTP, Login, RTR, Lupa Sandi | `routes/auth.ts` → `controllers/authController.ts` → `models/userModel.ts`, `models/otpModel.ts`, `models/sessionModel.ts` |
| Profil, Ganti Email (`target_email`), Ubah Sandi, Mutasi Kuota | `routes/user.ts` → `controllers/userController.ts` (`EMAIL_MISMATCH` jika `newEmail !== target_email`), `models/quotaMutationModel.ts` |
| Unggah Audio (Chunked 5MB, maks 200MB) | `routes/audio.ts` → `controllers/uploadController.ts` (`/init`, `/chunk`, `/complete`, `/abort`) |
| Rekam Web (`MediaRecorder`, maks 60 mnt) | Frontend: `components/dashboard/AudioUploadCard.vue` (`Wake Lock`, `beforeunload`, preview player) |
| Proses Audio, Durasi Lokal, AI Pipeline, Riwayat | `controllers/audioController.ts`, `services/aiService.ts` (`getAudioDuration`, `transcribeAudio`, `summarizeWithHuggingFace`, `summarizeWithOpenRouter`) |
| Pembayaran Midtrans, Webhook & Auto-Sync | `routes/payment.ts` → `controllers/paymentController.ts` → `services/paymentService.ts` (`verifySignature` SHA-512, `processWebhook`, `syncOrderStatus`) |
| Pengiriman Email OTP | `services/emailService.ts` (Resend API, outbound-only) |
| Panel Admin (Log, User, Kuota Manual, Suspend, Transaksi) | `routes/admin.ts` → `controllers/adminController.ts` (`checkAdminRole`, `getUserQuotaMutations` tersamar, `addUserQuota`, `updateUserStatus`) |

---

## 2. Keamanan, Isolasi Data (IDOR) & Tab Network
Jika diminta buka **Inspect Element → Tab Network (Fetch/XHR)**:
- **Identitas selalu diambil dari JWT (`request.user.id`)**, bukan dari parameter body/query client:
  - `GET /api/transcripts/:id` → `findByIdAndUserId(id, userId)` (milik user lain → `404`).
  - `DELETE /api/history/:id` → `deleteByIdAndUserId(id, userId)` (milik user lain → `403 FORBIDDEN`).
  - `POST /api/upload/chunk|/complete|/abort` → cek `meta.userId !== userId` (`403 FORBIDDEN`).
  - `GET /api/orders/:orderNumber`, `/sync`, `/simulate-pay` → cek `order.user_id !== user.id && user.role !== 'admin'` (`403`).
  - `/api/admin/*` → wajib `role === 'admin'` (`checkAdminRole`), dan riwayat mutasi user di admin menyamarkan judul berkas transkrip.
  - `POST /api/users/verify-email-change` → mengikat `otp_requests.target_email` agar `newEmail` tidak bisa diganti di tengah verifikasi OTP (`400 EMAIL_MISMATCH`).
- **Tidak ada secret di frontend/response:** `userModel.findById()` tidak pernah memilih `password_hash`; API key (`HF`, `OpenRouter`, `Resend`, `MIDTRANS_SERVER_KEY`) hanya ada di `backend/.env` (hanya `MIDTRANS_CLIENT_KEY` yang dikirim ke frontend karena memang *public key* Snap).
- **Semua API dipanggil lewat relative path `/api/*`** sehingga aman di `https://simpulkata.fragpoint.my.id`.

---

## 3. Jawaban Pertanyaan Teknis & Edge Case

1. **Bagaimana alur AI di balik layar?**
   - Upload berkas memakai *Chunked Upload* (5 MB/chunk, maks 200 MB) → dirangkai di `storage/uploads/`.
   - Server cek durasi lokal dulu via `music-metadata` → fallback `ffprobe` → fallback `ffmpeg` packet scan (`getAudioDuration`), lalu reservasi kuota atomik di PostgreSQL **sebelum** panggil AI (jika AI gagal/audio hening, otomatis `REFUND`).
   - Audio `> 10 menit` atau `> 25 MB` dipecah `ffmpeg` menjadi segmen MP3 mono 64kbps per 10 menit agar aman dari limit ukuran provider, lalu ditranskripsi via `openai/whisper-large-v3` (Hugging Face).
   - Teks mentah dibersihkan dari halusinasi/loop, lalu dirangkum oleh `google/gemma-4-31B-it` (fallback otomatis ke `nvidia/nemotron-3-ultra-550b-a55b:free` via OpenRouter).
   - Berkas audio fisik di server langsung dihapus (`safeUnlink()`).

2. **Kenapa cek durasi di server setelah upload, bukan di client?**
   - Codec/container tertentu (misal `.webm` dari `MediaRecorder` atau MP3 VBR) sering menghasilkan `Infinity`/`NaN` di browser, dan nilai dari client bisa di-spoof. Server butuh file utuh untuk `music-metadata`/`ffprobe`/`ffmpeg`. (Namun `initUpload` tetap menolak cepat `402` jika saldo sudah `<= 0`.)

3. **Kenapa rekam web maksimal 60 menit & tidak otomatis berhenti saat melebihi kuota?**
   - Sesuai SRS `UC-08` (*Alternative Flow A3*), `AudioUploadCard.vue` memasang batas aman 60 menit (`3600` detik) karena potongan `Blob` ditampung di RAM browser (`audioChunks`) sehingga mencegah tab *crash*/OOM. Jika durasi rekaman melebihi sisa kuota, pengecekan dilakukan saat klik **Proses Transkripsi** (`402 INSUFFICIENT_QUOTA`), sehingga hasil rekaman tetap aman dan bisa diproses setelah Top Up.

4. **Apakah ada masa berlaku (*expired*)?**
   - Kuota user berbasis **saldo detik/menit (*pay-as-you-go*, tidak hangus)**.
   - Yang memiliki *expiry*: **Order `pending` > 24 jam** (otomatis `cancelled`), **OTP > 5 menit**, **Access Token JWT 15 menit**, dan **Refresh Token 7 hari** (`user_sessions`).

5. **Keamanan & Keandalan Webhook Midtrans (`POST /api/webhook/payment`):**
   - **Signature Key**: Dihitung dengan `SHA512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)`. Berubah tiap transaksi karena `order_id`/nominal berbeda. `MIDTRANS_SERVER_KEY` hanya diketahui server Midtrans & Backend kita.
   - **Webhook duplikat**: Dicegah dengan *idempotency check* (`if (order.status === 'completed')` → abaikan, return `200 OK`).
   - **Jika webhook tertunda/terlewat (internet jelek)**: Selain retry otomatis dari Midtrans, backend punya `syncOrderStatus()` yang aktif menarik status ke Midtrans API (`GET /v2/:orderNumber/status`) saat user buka halaman Tagihan, detail pesanan, tombol `/sync`, atau saat Admin buka Transaksi Global.

6. **Infrastruktur, Cloudflare Tunnel & HTTP→HTTPS:**
   - **Arsitektur (`docker-compose.yml`)**: `Client Browser` ⇄ `Cloudflare Tunnel (HTTPS 443)` ⇄ `Frontend (:8080, Vue 3 + Vite Reverse Proxy)` ⇄ `Backend (:3000, Fastify)` ⇄ `PostgreSQL 15 (:5432)`.
   - **Outbound langsung dari Backend** (tanpa lewat Cloudflare Tunnel): `Hugging Face`, `OpenRouter`, `Midtrans (Checkout & /sync)`, dan `Resend (Email OTP, 1 arah)`.
   - **Webhook Midtrans** masuk lewat `Midtrans → Cloudflare Tunnel → Proxy :8080 → Backend :3000`.
   - **HTTP internal + HTTPS Cloudflare aman** karena *TLS Termination* di Cloudflare Tunnel menggunakan terowongan terenkripsi dari `cloudflared` tanpa membuka port `8080`/`3000`/`5432` ke internet publik.

7. **Kenapa testing dilakukan langsung di live (tidak ada staging terpisah)?**
   - Idealnya ada staging terpisah (dan dengan `docker-compose.yml` mudah di-split pakai `.env` + volume DB berbeda). Untuk skala proyek IPPL ini, isolasi dijaga dengan: (a) **60 unit test Vitest** memakai mocking penuh tanpa menyentuh DB live, (b) transaksi pembayaran memakai **Midtrans Sandbox**, dan (c) pengujian Black-Box memakai akun dummy terpisah.

---

## 4. Checklist Persiapan Akun Demo
- **Akun User A (Saldo menipis — siap pakai):** `kidaiki123usa@gmail.com` (`balance = 120` detik / `2 menit`) → untuk demo indikator kuota menipis, penolakan `402` untuk audio `> 2 menit`, dan Top Up Midtrans Sandbox.
- **Akun User B (Pembanding IDOR):** akun reguler lain untuk membuktikan di tab **Network** bahwa UUID transkrip/order milik User A ditolak (`404`/`403`) saat diakses User B.
- **Akun Admin:** untuk demo System Logs, Daftar Pengguna + Mutasi Tersamar, Tambah Kuota Manual, dan Suspend Akun.
- **Verifikasi Uji Terakhir:** `60/60` White-Box Vitest (`Pass`), `56/56` Black-Box (`Pass`), `13/13` Re-verifikasi QA (`Pass`).

---

## 5. Jawaban Pertanyaan White-Box Testing (`Vitest + V8 Coverage`)

### A. Metode & Ringkasan Hasil
- **Framework:** `Vitest v5.1.2` + `@vitest/coverage-v8` (`backend/tests/*.test.ts`).
- **Teknik:** *Control Flow Graph* (CFG), *Cyclomatic Complexity* `V(G) = P + 1`, *Basis Path Testing*, *Branch Coverage*, dan *Boundary Value Analysis* (BVA).
- **Total Suite:** **7 file test, 60 kasus uji, 100% Pass** (eksekusi ~3.7–4.8 detik).
  - Perintah demo cepat di terminal: `npm --prefix backend test` (atau `npm --prefix backend run test:coverage`).

### B. Contoh `V(G)` yang Bagus Dihafal
1. **`authController.login`** (`P = 5 → V(G) = 6` jalur): validasi input `400`, email tidak ada `401`, password salah `401`, status `PENDING` `403`, status `SUSPENDED` `403`, sukses `ACTIVE` `200`.
2. **`audioController.processAudio`** (`P = 7 → V(G) = 8` jalur): cek auth, format, file `0 bytes`, saldo `<= 0`, durasi lokal `0 detik`, reservasi kuota atomik gagal `402` sebelum AI + `safeUnlink()`, hingga sukses.
3. **`paymentService.processWebhook`** (`P = 5 → V(G) = 6` jalur): order `404`, signature SHA-512 salah `401`, idempotency duplicate `200`, `settlement` tambah saldo, `cancel`/`expire` gagal, `pending`.

### C. Pertanyaan Jebakan yang Sering Muncul
- ***"Kenapa pakai `vi.mock`, tidak nembak DB/AI beneran?"***
  → White-Box menguji **logika percabangan kode internal** secara deterministik dan terisolasi (misal memaksa cabang `bcrypt.compare -> false` atau `reserveBalance -> null`) tanpa mengotori DB live dan tanpa membakar kuota API AI. (Untuk DB/API nyata diuji di Black-Box E2E.)
- ***"Kenapa V8 Code Coverage keseluruhan `26.37%`, bukan 80–100%?"***
  → Angka `26.37%` dihitung terhadap seluruh baris di 7 file besar (termasuk fungsi integrasi eksternal `ffmpeg`/`Resend`/ekspor CSV yang diuji di Black-Box). Pengujian White-Box difokuskan pada **fungsi-fungsi inti berisiko tinggi** (auth, kuota atomik, chunk upload BVA `200MB`, signature SHA-512, privasi admin, `target_email` OTP), di mana seluruh **60/60 basis path lulus 100%** (contoh: `userController.ts` `42.30%`, `authController.ts` `35.84%`, `adminController.ts` `34.80%`).
