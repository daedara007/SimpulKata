# Changelog

Semua perubahan penting pada proyek **SimpulKata** akan didokumentasikan di berkas ini.

Format berkas ini mengacu pada [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
dan mengikuti prinsip [Semantic Versioning (SemVer)](https://semver.org/spec/v2.0.0.html).

---

## [1.1.0] - 2026-12-13 - Retensi Privasi Otomatis, Halaman Legal, & Peningkatan UX

### Added
- **Layanan Retensi Privasi Transkrip (`backend/src/services/retentionService.ts`)**:
  - Menambahkan penghapusan otomatis transkrip berstatus `'completed'` / `'failed'` yang melewati batas `TRANSCRIPT_RETENTION_DAYS` (bawaan `7` hari di `.env` / `.env.example`).
  - Berjalan saat server startup, secara periodik setiap **5 menit**, serta secara *on-demand* saat `GET /api/history` dan `GET /api/transcripts/:id` dipanggil agar data kedaluwarsa langsung dibersihkan seketika.
  - Mengekspos `retentionDays` pada `/api/health`, `/api/history`, dan `/api/transcripts/:id`.
- **Disclaimer Privasi & Timer Hitung Mundur (`frontend/src/utils/retention.ts`, `HistoryView.vue`, `TranscriptDetailView.vue`, `AudioResultCard.vue`)**:
  - Menampilkan banner kebijakan retensi dan badge hitung mundur live (*"Tersisa X hari Y jam sebelum dihapus"*), serta auto-refresh saat item di Riwayat menyentuh batas kedaluwarsa.
- **Halaman Publik Legal & Fallback 404 (`PrivacyPolicyView.vue`, `TermsOfServiceView.vue`, `NotFoundView.vue`)**:
  - Menambahkan halaman dokumen minimalis `/privasi` (Kebijakan Privasi) dan `/ketentuan` (Ketentuan Layanan) dengan nilai retensi dinamis dari `/api/health`, terhubung melalui footer dan form registrasi.
  - Menambahkan halaman fallback `404` sederhana pada `/:pathMatch(.*)*` dengan tombol kembali ke Beranda.

### Changed
- **Pratinjau Markdown Ter-sanitasi di Riwayat (`HistoryView.vue`)**: Mengganti potongan teks mentah pada kartu riwayat dengan rendering HTML ter-sanitasi (`marked` + `DOMPurify`) dan batas tinggi bergradasi agar cetak miring (`*...*`), tebal, dan daftar poin tampil rapi.
- **Pesan Wake Lock Adaptif (`AudioUploadCard.vue`)**: Menyesuaikan teks peringatan *Screen Wake Lock* agar menampilkan istilah perangkat desktop/mobile secara adaptif.
- **Navigasi & Ketahanan Layanan (`DashboardNavbar.vue`, `Home.vue`, `docker-compose.yml`)**: Mengarahkan logo Dashboard ke `/`, mengganti `overflow-x-hidden` ke `overflow-x-clip` di `Home.vue` agar navbar `sticky top-0` mengikuti scroll, serta menambahkan `restart: unless-stopped` dan healthcheck Postgres pada `docker-compose.yml`.
- **Pembaruan Dokumentasi & Suite Pengujian (`v1.1.0`)**:
  - Memperbarui White-Box suite menjadi **8 berkas / 67 kasus uji** (`retentionService.test.ts` + 2 test retensi `audioController.test.ts`), Black-Box menjadi **59 skenario** (**55/55 Puppeteer** + **47 screenshot**), serta menyinkronkan `SRS.md`, `SDD.md`, `SD-11`, `AD-11`, `Test Case Simpulkata.xlsx`, dan berkas `.docx` di `referensi/docs/`.

---

## [1.0.2] - 2026-12-06 - Rilis Stabil (Production Environment & Perbaikan UI Unggah/Riwayat)

### Changed
- **Aktivasi Mode Production (`backend/.env`, `docker-compose.yml`, `server.ts`)**: Menetapkan `NODE_ENV=production` dan memperbarui konfigurasi CORS multi-origin (`https://simpulkata.fragpoint.my.id`, `http://localhost:8080`, beserta dukungan metode `PATCH`) serta sanitasi pesan error 500 untuk kesiapan deploy publik.
- **Finalisasi Versi Stabil `v1.0.2`**: Menghapus label prarilis `-beta` pada seluruh manifest aplikasi (`backend`, `frontend`, `scripts/blackbox`), endpoint `/api/health`, badge antarmuka, serta skrip verifikasi.

### Fixed
- **Pembersihan State Unggahan & Perekaman (`AudioUploadCard.vue`, `audioController.ts`)**: Mengosongkan berkas yang dipilih dan pratinjau rekaman secara otomatis setelah transkripsi berhasil selesai maupun saat berpindah antar-tab `Unggah Berkas` dan `Rekam Langsung`.
- **Empty State & Counter Tab Filter Riwayat (`HistoryView.vue`, `historyController.ts`)**: Memisahkan `allTotalRecords` agar badge jumlah tab `Semua` tidak ikut menjadi `0` ketika memfilter `Selesai`/`Gagal`, serta menampilkan pesan kosong khusus filter beserta tombol reset alih-alih pesan *"Belum Ada Transkripsi"*.

---

## [1.0.2-beta] - 2026-11-28 - Bugfix UI Ubah Kata Sandi, Pembaruan Paket Beranda, & Pengujian IPPL Penuh

### Fixed
- **Perbaikan Alert Sukses Ubah Kata Sandi (`useProfileController.ts`)**: Memperbaiki *bug UX* di mana pesan sukses `pwdSuccessMessage` langsung terhapus oleh pemanggilan `resetPasswordForm()` sebelum sempat dirender di UI saat pengguna mengubah kata sandi.
- **Perbaikan TypeScript Config (`frontend/tsconfig.node.json`)**: Mengaktifkan `"allowJs": true` agar `vite.config.js` terbaca tanpa galat `No inputs were found`.
- **Optimasi Header Cache Dev & Layout Kartu Paket (`vite.config.js`, `PricingSection.vue`)**: Memperbaiki *spacing* grid dan *shorthand* CSS jarak kartu paket kuota, menghapus badge tumpang-tindih pada Edukasi Pro, serta menambahkan header `Cache-Control` pada dev server agar perubahan styling langsung termuat melewati Cloudflare Tunnel.

### Added
- **Pengujian Otomatis White-Box (Vitest — 58/58 Pass)**:
  - Memperluas suite unit test backend ke **7 modul inti** (58 test case) beserta laporan formal `referensi/TESTING_WHITEBOX.md` dan lampiran verbatim `referensi/TESTING_WHITEBOX_OUTPUT.md`.
- **Pengujian Otomatis Black-Box E2E (Puppeteer — 52/52 Pass + 43 Screenshot)**:
  - Menambahkan runner otomatis [`scripts/blackbox/run-blackbox.mjs`](scripts/blackbox/run-blackbox.mjs) berbasis Chromium *headless* beserta **43 bukti tangkapan layar aktual** (`referensi/screenshots/`) yang disematkan langsung ke `referensi/TESTING_BLACKBOX.md` dan `referensi/TESTING_BLACKBOX.csv`.

---

## [1.0.1-beta] - 2026-11-27 - Admin User Controls, Midtrans Auto-Sync, & Gemma 4 Summarizer

### Added
- **Kontrol Detail Pengguna & Manajemen Kuota oleh Admin (`AdminUserDetailModal.vue`)**:
  - Menambahkan modal detail pengguna pada halaman Daftar Pengguna Admin untuk melihat riwayat mutasi kuota per pengguna (`GET /api/admin/users/:userId/quota-mutations`) dengan penyamaran detail berkas transkrip demi menjaga privasi pengguna.
  - Menambahkan fitur penambahan kuota manual langsung oleh administrator (`POST /api/admin/users/:userId/quota`, tercatat sebagai `MANUAL_ADJUSTMENT` di ledger mutasi & log `PAYMENT`).
  - Menambahkan fitur penangguhan (`SUSPENDED`) dan pengaktifan kembali (`ACTIVE`) akun pengguna (`PATCH /api/admin/users/:userId/status`) yang langsung mencabut sesi refresh token aktif dan memblokir akses login/JWT/reset password.
- **Sinkronisasi Otomatis Pembayaran Midtrans (`POST /api/orders/:orderNumber/sync`)**:
  - Menambahkan auto-sync status pesanan *pending* ke Midtrans API beserta penanganan status kedaluwarsa (*expired*) dan pembaruan saldo kuota secara reaktif di Navbar.
- **Filter Sumber Log `PAYMENT` di Panel Log Sistem**:
  - Menambahkan opsi filter sumber modul `PAYMENT` pada halaman Log Sistem Admin (`AdminLogsView.vue`).

### Changed
- **Pembaruan Landing Page Paket Kuota & FAQ**:
  - Memperbarui kartu pilihan paket kuota resmi Midtrans pada halaman utama (`PricingSection.vue`): Starter Free (30 menit, Rp 0), Paket Starter (200 menit, Rp 50.000), Edukasi Pro (450 menit, Rp 100.000), dan Enterprise (1.200 menit, Rp 250.000) dengan tombol navigasi otomatis ke checkout/topup.
  - Memperbarui jawaban FAQ (`FaqSection.vue`) terkait ketersediaan paket kuota tambahan berbayar via Midtrans Payment Gateway dan simulator sandbox.
  - Memperbaiki fleksibilitas tab status filter riwayat (`HistoryView.vue`) di layar ponsel agar tidak ter-stretch.
- **Pembaruan Model AI Summarizer**:
  - Mengganti model rangkuman utama menjadi `google/gemma-4-31B-it` melalui Hugging Face Inference API dengan mekanisme *fallback* otomatis ke `nvidia/nemotron-3-ultra-550b-a55b:free` via OpenRouter.
- **Penyempurnaan Antarmuka Admin & Tagihan**:
  - Memindahkan modal detail pengguna ke `<body>` via `<Teleport>` agar *backdrop blur* menutupi seluruh viewport termasuk navbar.
  - Menghapus label kode teknis internal (seperti `SRS UC-16`) dan banner/kartu redundan pada daftar pengguna dan tab mutasi saldo kuota.
  - Memperbaiki *spacing* dan tampilan card konfirmasi penangguhan akun di modal detail pengguna.
- **Kenaikan Versi & Dokumentasi API**:
  - Memperbarui versi aplikasi ke `v1.0.1-beta` pada `backend/package.json`, `frontend/package.json`, `backend/src/server.ts`, `DashboardLayout.vue`, dan `HomeFooter.vue`.
  - Memperbarui daftar endpoint API terbaru pada `README.md`.

---

## [1.0.0-beta] - 2026-11-24 - Milestone Beta IPPL (Full Lifecycle, Quota Mutation Audit, & Polished UX)

### Added
- **Sistem Audit Log Mutasi Saldo Kuota (*Quota Mutation Ledger*)**:
  - Menambahkan tabel `quota_mutations` di PostgreSQL dengan indeks performa untuk mencatat riwayat keluar-masuknya detik saldo kuota (`users.balance`).
  - Mengintegrasikan pencatatan mutasi secara atomik pada 4 skenario operasional:
    1. **Top Up Kuota (CREDIT)** via webhook Midtrans, simulasi sandbox, dan on-demand sync.
    2. **Transkripsi Audio (DEBIT)** saat reservasi kuota audio berhasil dipotong.
    3. **Pengembalian Kuota / Refund (CREDIT)** saat terjadi kegagalan pemrosesan AI atau deteksi audio hening tanpa ucapan.
    4. **Registrasi Akun Baru (CREDIT)** sebagai kuota sambutan awal 30 menit (1.800 detik).
  - Menyediakan endpoint API `GET /api/users/quota-mutations` dengan filter jenis mutasi (`ALL`, `CREDIT`, `DEBIT`) dan paginasi data.
  - Memperbarui antarmuka pengguna `UserTransactionsView.vue` pada menu **Tagihan** dengan sub-tab terintegrasi:
    - Tab 1: `[💳 Riwayat Pembelian (Top Up)]` — Menampilkan invoice Midtrans dan status pesanan finansial.
    - Tab 2: `[⏱️ Mutasi Saldo Kuota]` — Menampilkan tabel audit keluar-masuknya durasi audio dengan badge penambahan hijau (`+`) dan pemotongan merah (`-`), durasi waktu manusiawi, serta sisa kuota akhir.
- **Ketahanan Rekaman & Unggahan Mobile (*Screen Wake Lock & Exit Guards*)**:
  - Mengintegrasikan Screen Wake Lock API (`navigator.wakeLock`) selama proses perekaman audio langsung dan chunked upload agar layar ponsel tidak mati atau terkunci secara otomatis.
  - Menambahkan pengaman `beforeunload` untuk mencegah pengguna tidak sengaja menutup peramban saat upload sedang berlangsung.
  - Menambahkan mekanisme *chunk retry 3x* dengan *exponential backoff* pada kegagalan jaringan seluler.
- **Pembersih Halusinasi & Pengulangan Whisper (*Repetition Loop Cleaner*)**:
  - Mengembangkan sanitasi teks cerdas `cleanWhisperTranscript()` di backend untuk memangkas pengulangan kata patologis Whisper (misal ratusan repetisi kalimat pada audio hening/musik latar) dan membuang halusinasi outro video YouTube.
  - Menyetel parameter inferensi Whisper: `condition_on_previous_text: false`, `compression_ratio_threshold: 2.4`, `repetition_penalty: 1.2`, serta bahasa bawaan otomatis (*Auto-Detect*).

### Changed
- **Penyederhanaan Navbar Responsif (*Single-Row Layout*)**:
  - Mengompakkan tombol tab navigasi utama (`Transkripsi`, `Riwayat`, `Tagihan`, `Admin`) menjadi satu baris bersih dan menyatukan widget sisa kuota dengan tombol top-up.
  - Mengisolasi sub-navbar bawah khusus layar ponsel kecil (`< 640px`) sehingga tampilan desktop dan tablet tetap lega dan proporsional.
- **Kenaikan Versi Sistem ke `v1.0.0-beta`**:
  - Memperbarui versi pada `backend/package.json`, `frontend/package.json`, endpoint healthcheck Fastify `/health`, serta badge footer `DashboardLayout.vue` dan `HomeFooter.vue`.

---

## [0.5.0-alpha] - 2026-11-03 - Milestone 50% IPPL (Core MVP & Live Audio Intelligence)

### Added
- **Implementasi Riwayat Transaksi Pribadi (SRS UC-18 / SD-18) & Transaksi Global Administrator (SRS UC-17 / SD-17) — Milestone 100% (18/18 Use Case Selesai)**:
  - **UC-18 (Melihat Transaksi Pribadi - Pengguna Reguler)**:
    - Menyediakan endpoint API `GET /api/orders/my-orders` dengan filter isolasi data multi-tenant `user_id = id_pengguna_aktif` dan paginasi.
    - Membangun halaman antarmuka `UserTransactionsView.vue` di rute `/transactions` (alias `/orders`) lengkap dengan kartu metrik sisa kuota, tabel riwayat pesanan (Nomor Order, Paket Kuota, Menit Tambahan, Nominal Rupiah, Status Badge, dan Waktu Transaksi).
    - Menyediakan alur alternatif A1 (*empty state* informatif saat belum pernah membeli kuota) dengan tombol *Call to Action* buka `TopUpModal`, serta aksi lanjutan *Bayar Sekarang* bagi pesanan berstatus *pending*.
    - Menambahkan tautan navigasi **"Tagihan"** pada `DashboardNavbar.vue`.
  - **UC-17 (Melihat Transaksi Global & Total Revenue - Administrator)**:
    - Menyediakan endpoint API `GET /api/admin/transactions` dan `GET /api/admin/transactions/export` (CSV) dengan proteksi otorisasi peran `role === 'admin'` (kepatuhan SDD TC-05).
    - Menambahkan kalkulasi analitik agregasi finansial `getRevenueStats`: Total Pendapatan Sukses (Rp), Transaksi Selesai, Menunggu Pembayaran, dan Transaksi Gagal/Dibatalkan.
    - Membangun halaman antarmuka `AdminTransactionsView.vue` pada rute `/admin/transactions` lengkap dengan 4 widget kartu metrik finansial, filter multi-kriteria (Status, Rentang Tanggal, Pencarian Teks Bebas), tabel transaksi global, dan tombol *Ekspor CSV*.
    - Memperbarui sub-navigasi panel admin di seluruh halaman manajemen (*Log Sistem*, *Daftar Pengguna*, *Transaksi Global*) menjadi 3 tab terintegrasi dan bersih dari label teknis internal.
- **Implementasi Sistem Pembayaran & Top Up Kuota Midtrans Sandbox (SRS UC-13 & UC-14 / SD-13 & SD-14)**:
  - Membuat tabel `orders` di basis data PostgreSQL sesuai `referensi/erd.puml` lengkap dengan indeks performa dan trigger `updated_at`.
  - Mengembangkan modul DAO `orderModel.ts` dan layanan `paymentService.ts` dengan dukungan 3 paket kuota resmi:
    - *Paket Starter*: 200 Menit (12.000 detik) - Rp50.000
    - *Paket Edukasi Pro*: 450 Menit (27.000 detik) - Rp100.000
    - *Paket Enterprise*: 1.200 Menit (72.000 detik) - Rp250.000
  - Menyediakan endpoint API:
    - `GET /api/orders/packages`: Mengambil katalog paket kuota.
    - `POST /api/orders/checkout`: Inisiasi pesanan pending dan request token Snap Midtrans.
    - `GET /api/orders/:orderNumber`: Pengecekan status transaksi.
    - `POST /api/webhook/payment`: Webhook notifikasi Midtrans dengan verifikasi Digital Signature SHA-512 (kepatuhan SDD TC-04) dan proteksi Idempotency duplikasi transaksi (kepatuhan SDD TC-08).
    - `POST /api/orders/:orderNumber/simulate-pay`: Simulator pembayaran sukses sandbox untuk demo dan pengujian lokal tanpa hambatan koneksi.
  - Membangun komponen antarmuka `TopUpModal.vue` dengan seleksi kartu paket kuota, pemanggilan Midtrans Snap Popup, serta integrasi tombol `⚡ Top Up` di `DashboardNavbar.vue` yang memperbarui saldo secara instan dan reaktif.
- **Implementasi Panel Kelola Daftar Pengguna (SRS UC-16 / SD-16) & Ekspor CSV**:
  - Mengembangkan endpoint API Admin:
    - `GET /api/admin/users`: Mengambil daftar seluruh pengguna dengan filter status (`ACTIVE`, `PENDING`, `SUSPENDED`), pencarian nama/email, paginasi 50 baris per halaman, serta ringkasan statistik (Total Pengguna, Aktif, Pending, Suspended, Total Saldo Kuota).
    - `GET /api/admin/users/export`: Mengunduh berkas daftar pengguna format `.csv` dengan header escaped dan kutipan aman.
  - Membangun antarmuka Administrator `AdminUsersView.vue` pada rute `/admin/users` yang diproteksi guard `requiresAdmin: true`.
  - Dilengkapi 4 kartu widget metrik real-time, tab navigasi admin terpadu (*Daftar Pengguna* & *Log Sistem*), tabel responsif dengan badge status, indikator kuota berwarna, paginasi, dan tombol ekspor CSV.
- **Implementasi Sistem Log Terpusat (SRS UC-15 / SD-15) & Penyempurnaan Error Handler**:
  - Membuat tabel `system_logs` di PostgreSQL dan modul DAO `logModel.ts` untuk merekam aktivitas autentikasi, unggahan, segmentasi Whisper, inferensi Llama 3.1, dan audit error sistem.
  - Membangun `logService.ts` terpusat bersifat non-blocking asynchronous fire-and-forget yang terhubung ke Fastify Global Error Handler dan background AI pipeline.
  - Mengembangkan endpoint API Admin:
    - `GET /api/admin/logs`: Mengambil riwayat log sistem dengan filter level (`ALL`, `ERROR`, `WARN`, `INFO`), filter sumber modul, pencarian kata kunci, serta paginasi.
    - `GET /api/admin/logs/export`: Mengunduh berkas laporan riwayat log dalam format `.csv` dengan header escaped.
  - Membangun halaman antarmuka Administrator baru `AdminLogsView.vue` pada rute `/admin/logs` lengkap dengan widget statistik (Total, Error, Warn, Info), badge status warna, filter interaktif, auto-refresh polling 30 detik (SRS UC-15 step 7), dan tombol ekspor CSV.
  - Menambahkan tautan navigasi khusus "Log Sistem" pada `DashboardNavbar.vue` yang hanya muncul bagi pengguna berstatus `role === 'admin'`.
  - Menyempurnakan penanganan galat (*error handler*) end-to-end: menghapus dialog kaku `alert(...)` peramban, menyaring pesan galat teknis internal (*sanitized user-friendly messages*), serta menyediakan kartu status error interaktif dengan tombol "Coba Unggah Ulang" pada `AudioUploadCard.vue`.
- **Pembaruan Desain Tabbed Preview & Halaman Mandiri Detail Riwayat (`/transcripts/:id`)**:
  - Memperbarui komponen `AudioResultCard.vue` dengan antarmuka Tabbed modern bergaya Fathom AI: tab **Rangkuman (SUMMARY)** dan **Transkrip Lengkap (TRANSCRIPT)** dengan garis indikator aktif cyan dan toolbar aksi cepat (*Salin Rangkuman*, *Salin Transkrip*, dan *Unduh TXT*).
  - Membuat halaman mandiri baru `TranscriptDetailView.vue` pada rute `/transcripts/:id` (alias `/history/:id`) khusus untuk membaca dokumen riwayat secara fokus tanpa terganggu kotak unggah audio.
  - Memperbarui halaman `HistoryView.vue` sehingga mengeklik kartu riwayat atau tombol *"Lihat Detail"* langsung membuka halaman dokumen mandiri `/transcripts/:id`.
  - Membersihkan halaman Studio Transkripsi (`TranscribeView.vue`) agar selalu siap untuk memproses berkas/rekaman audio baru tanpa memuat riwayat lama secara otomatis.
- **Segmentasi Audio Pintar untuk Whisper AI (Bypass Limit HTTP 413 Provider / fal-ai)**:
  - Mengatasi galat `HTTP 413 Payload Too Large` saat mengirim audio panjang (>10 menit atau ukuran konversi >25MB, misal audio 2 jam 14 menit / 8.084 detik) ke Hugging Face Inference API / provider fal-ai.
  - Memotong rekaman audio berdurasi panjang secara otomatis menjadi segmen 10 menit (600 detik) berformat MP3 64kbps mono (~4.8MB per segmen) dalam satu lintasan *ffmpeg*.
  - Mengirimkan segmen secara berurutan dengan retry cerdas (*exponential backoff* untuk *cold-start* 503 & *rate-limit* 429), menggabungkan teks transkripsi dari seluruh segmen secara mulus, serta menghapus berkas fisik segmen seketika.
  - Memperluas kapasitas rangkuman Llama 3.1 8B Instruct hingga 120.000 karakter dengan pemotongan cerdas jika melebihi konteks, mencegah galat `TEXT_TOO_LONG`.
- **Mekanisme Chunked Audio Upload (Bypass Limit 100MB Cloudflare Edge & Dukungan 200MB)**:
  - Mengatasi galat `HTTP 413 Payload Too Large` saat mengunggah berkas besar (>100MB, misal 132MB) melalui Cloudflare Tunnel publik.
  - Memotong berkas audio di sisi klien menjadi kepingan-kepingan berukuran 5MB menggunakan `File.prototype.slice()` dan mengunggahnya secara berurutan.
  - Mengembangkan endpoint backend baru:
    - `POST /api/upload/init`: Inisiasi sesi upload berkas hingga 200MB dan validasi kuota awal.
    - `POST /api/upload/chunk`: Menerima kepingan chunk multipart dan menyimpannya ke direktori sesi sementara.
    - `POST /api/upload/complete`: Merangkai kepingan secara streaming (Node.js stream pipeline) menjadi berkas utuh di disk, memvalidasi durasi lokal (`music-metadata`), reservasi kuota atomik, dan memicu Whisper STT serta Llama 3.1 summarization di latar belakang.
    - `POST /api/upload/abort`: Membatalkan sesi dan membersihkan kepingan sementara.
  - Pembersih otomatis (*garbage collector*) kepingan chunk yang menggantung saat server startup (`cleanupExpiredChunks`).
  - Indikator antarmuka real-time di `AudioUploadCard.vue`: bilah persentase nyata (`0% - 100%`), penghitung data terkirim (`90.0 MB / 132.4 MB`), nomor kepingan aktif (`Kepingan 18/27`), serta status tahapan proses (*Menyatukan berkas...*, *Mentranskripsikan audio...*, *Menyusun rangkuman intisari...*).
- **Pemisahan Halaman Dashboard & Integrasi Vue Router (v4)**:
  - Mengintegrasikan library resmi `vue-router@4` dengan History API dan route navigation guards (`requiresAuth` dan `guestOnly`).
  - Memisahkan dashboard yang sebelumnya bertumpuk menjadi dua halaman mandiri berdedikasi:
    - `/dashboard` (atau `/transcribe`): Halaman Studio Transkripsi lebar penuh (fokus pada unggah audio 200MB, rekam suara langsung, dan hasil rangkuman AI).
    - `/history`: Halaman Arsip Riwayat Transkripsi lengkap dengan fitur pencarian nama berkas, filter status, statistik kata/durasi, salin teks cepat, serta tombol "Buka di Studio Transkripsi".
  - Menyederhanakan `App.vue` dengan `<router-view>` dan menghapus parsing manual `window.location.hash` serta logika kondisional `v-if/v-else-if`.
  - Menambahkan navigasi tab di desktop navbar dan mobile sticky sub-navbar untuk perpindahan halaman yang mulus.
- **Peningkatan Batas Ukuran Unggah Berkas Menjadi 200MB**:
  - Menyesuaikan konfigurasi plugin `@fastify/multipart` backend dan variabel lingkungan `MAX_UPLOAD_SIZE_MB` menjadi 200MB.
  - Memperbarui validasi ukuran berkas di frontend controller dan keterangan panduan pengguna di kartu unggah menjadi maksimal 200MB.
  - Menambahkan proteksi kompresi otomatis audio besar ke format MP3 64kbps mono 16kHz sebelum pengiriman ke Hugging Face guna mencegah limitasi payload HTTP 413.
- **Identitas Visual & Integrasi Logo Resmi SimpulKata**:
  - Mengintegrasikan logo resmi SimpulKata (`referensi/Logo SimpulKata.jpg`) ke seluruh antarmuka aplikasi.
  - Optimasi aset web modern: `frontend/public/logo.png` (512x512) dan favicon `frontend/public/favicon.png` (64x64).
  - Pemasangan logo bermerek pada Navbar Beranda (`HomeNavbar.vue`), Navbar Dashboard (`DashboardNavbar.vue`), Kartu Autentikasi (`Auth.vue`), Footer, dan Tab Peramban.
  - Badge rilis formal `v0.5.0-alpha` pada footer antarmuka Beranda dan Dashboard.
- **Peningkatan Responsivitas Tampilan Ponsel (Mobile UI Overhaul)**:
  - Mengatur ulang hierarki tampilan dashboard di layar HP (`order-1 lg:order-2`): menu Unggah/Rekam Audio kini tampil pertama di bagian atas, sedangkan riwayat berada di bawah.
  - Membatasi lebar tombol CTA hero (`max-w-xs`) agar tidak meregang berlebihan (*edge-to-edge*) di ponsel.
  - Merapikan tata letak navbar mobile: mencegah badge kuota melipat dua tingkat, menyederhanakan tombol keluar menjadi ikon di layar sempit, dan mencegah teks tombol navigasi terpotong.
  - Mengganti dialog blocking `window.alert()` menjadi kartu alert reaktif di dalam UI agar thread browser mobile tidak membeku.
  - Mengganti wildcard `accept="audio/*"` menjadi ekstensi eksplisit (`.mp3,.wav,.m4a,.webm,.ogg`) untuk mencegah browser Android me-reload tab akibat keterbatasan memori.
- **Dukungan Format WebM & Fallback Durasi Audio Packet Scan (`UC-08`, `SD-08`)**:
  - Menambahkan *Fallback 2* berbasis packet scanning cepat `ffmpeg -vn -c:a copy -f null -` pada `backend/src/services/aiService.ts` untuk membaca durasi audio browser WebM (`MediaRecorder`) yang tidak memiliki tag durasi container.
  - Otomatisasi konversi format berkas non-MP3 (`.webm`, `.ogg`, `.wav`, `.m4a`) menjadi MP3 mono 16kHz sebelum dikirim ke Hugging Face Whisper untuk akurasi dan kompatibilitas maksimal.
  - Pemutar audio pratinjau kustom (*custom audio player*) bertema glassmorphism dengan slider seek presisi yang terikat langsung ke durasi rekaman asli.
- **Fitur Perekaman Audio Langsung via Browser (`UC-08`, `SD-08`)**:
  - **Dukungan Format WebM & OGG Backend (`backend/src/controllers/audioController.ts`)**:
    - Menambahkan `.webm` dan `.ogg` pada daftar ekstensi yang diizinkan (`ALLOWED_EXTENSIONS`).
    - Dukungan konversi otomatis via `ffmpeg` dan probe durasi lokal via `music-metadata`.
  - **Antarmuka Rekaman Suara Web (`frontend/src/components/dashboard/AudioUploadCard.vue`)**:
    - Menambahkan tab selector: `Unggah Berkas` dan `Rekam Langsung`.
    - Integrasi MediaRecorder API dengan visualisasi animasi pulsasi mikrofon saat merekam.
    - Timer durasi langsung (`00:00`), tombol kontrol jeda/lanjut/hentikan rekaman.
    - Pemutar audio pratinjau (`<audio controls>`) sebelum audio dikirim ke server.
    - Tombol rekam ulang dan deteksi proteksi konteks aman (*Secure Context*) peramban (Edge/Chrome).
- **Fitur Menghapus Riwayat Transkripsi (`UC-12`, `SD-12`, `TC-07`)**:
  - **Backend API (`DELETE /api/history/:id`)**:
    - Endpoint penghapusan riwayat dengan validasi autentikasi JWT dan proteksi IDOR (`user_id = auth.user.id`).
    - Penghapusan aman berkas fisik sementara (jika masih tersimpan) via helper `safeUnlink()`.
    - Method DAO `transcriptModel.deleteByIdAndUserId(id, userId)` dan `transcriptModel.findById(id)`.
  - **Frontend UI & State Management**:
    - Tombol hapus (ikon tempat sampah) pada setiap kartu item riwayat di `HistoryPanel.vue`.
    - Modal dialog konfirmasi penghapusan bertema glassmorphism untuk mencegah penghapusan tidak disengaja.
    - Integrasi controller `historyController.deleteHistoryItem(id)` dan otomatis membersihkan tampilan hasil aktif jika riwayat yang sedang dibuka dihapus.
- **Indikator Visual Ambang Batas Kuota Berwarna Sesuai Desain (`UC-06`, `SD-06`)**:
  - Menyesuaikan tampilan badge saldo sisa kuota pada `DashboardNavbar.vue` dan `AudioResultCard.vue`:
    - `> 600s` (> 10 menit): Badge hijau emerald (`bg-emerald-500/10 text-emerald-300 border-emerald-500/30`).
    - `300s - 600s` (5-10 menit): Badge kuning amber (`bg-amber-500/10 text-amber-300 border-amber-500/30`).
    - `< 300s` (< 5 menit): Badge merah rose dengan efek berkedip (`bg-rose-500/10 text-rose-300 border-rose-500/30 animate-pulse`).
- **Pengiriman Email Transaksional via Domain Kustom Terverifikasi**:
  - Mengonfigurasi domain kustom `auth.simpulkata.fragpoint.my.id` pada Resend API (`EMAIL_FROM=SimpulKata <noreply@auth.simpulkata.fragpoint.my.id>`).
  - Memungkinkan pengiriman kode OTP pendaftaran, verifikasi perubahan email, dan pemulihan kata sandi ke seluruh alamat email publik tanpa batasan sandbox akun gratis.

### Added
- **Fitur Mengubah Kata Sandi saat Login (`UC-05`, `SD-05`)**:
  - **Backend API (`PUT /api/users/change-password`)**:
    - Memverifikasi kata sandi lama via `bcrypt.compare` dengan hash di database (`userModel.getPasswordHash`).
    - Validasi kebijakan kata sandi baru: minimal 8 karakter, wajib kombinasi huruf dan angka (SRS E2), konfirmasi sandi harus cocok (SRS A3), dan kata sandi baru tidak boleh sama dengan kata sandi lama (SRS A4).
    - Hashing kata sandi baru (bcrypt 10 rounds) dan pembaruan pada tabel `users` (`userModel.updatePassword`).
    - Pencabutan seluruh sesi aktif pengguna di tabel `user_sessions` (`sessionModel.deleteByUserId`) untuk mitigasi keamanan sesi ganda (SD-05 Langkah 13).
  - **Frontend UI & State Management (Vue 3 + TypeScript)**:
    - Menambahkan sistem tab navigasi `[👤 Profil Saya]` dan `[🔒 Ubah Sandi]` pada modal profil & akun di `frontend/src/components/Dashboard.vue`.
    - Menyediakan form pengubahan kata sandi lengkap dengan tombol toggle visibilitas sandi (mata) untuk field *Password Saat Ini*, *Password Baru*, dan *Konfirmasi Password Baru*.
    - Menampilkan checklist interaktif ketentuan kata sandi (minimal 8 karakter, kombinasi huruf & angka, konfirmasi cocok, berbeda dari sandi lama).
    - Menambahkan method `userModel.changePassword` pada `frontend/src/models/userModel.ts` dan integrasi ke composable controller `useProfileController.ts`.
    - Menghapus sesi lokal (`authModel.clearSession`) dan mengalihkan pengguna kembali ke halaman login (UC-02) secara otomatis setelah pengubahan kata sandi berhasil.
- **Fitur Mengubah Profil Pengguna (Nama, Avatar, dan Email dengan Verifikasi OTP & Password) (`UC-04`, `SD-04`)**:
  - **Skema Database**: Menambahkan kolom `avatar_url VARCHAR(500)` pada tabel `users` (`simpulkata_db`), serta memperbarui skrip `backend/init.sql` dan diagram `referensi/erd.puml`.
  - **Endpoint Backend API (`/api/users`)**:
    - `GET /api/users/profile`: Mengambil data profil pengguna terautentikasi (`id`, `name`, `email`, `role`, `status`, `balance`, `avatar_url`).
    - `PUT /api/users/profile`: Memperbarui profil (`name`, `avatar_url`) dengan validasi keamanan wajib konfirmasi kata sandi saat ini (`currentPassword` via bcrypt). Jika pengguna mengajukan perubahan email baru:
      - Memvalidasi keunikan email baru di database (`409 Conflict`).
      - Menerapkan jeda *cooldown* 60 detik dan menerbitkan kode OTP 6-digit (`context = 'email_change'`) ke alamat email baru.
      - Memperbarui nama dan avatar terlebih dahulu, lalu mengembalikan status `requiresEmailOtpVerification: true`.
    - `POST /api/users/verify-email-change`: Memverifikasi kode OTP 6-digit untuk finalisasi perubahan alamat email, mengubah email pengguna di database, menandai OTP digunakan (`is_used = TRUE`), dan mencabut seluruh sesi login lama selain sesi aktif untuk menjaga keamanan akun.
  - **Email Service**: Menambahkan template email HTML responsif `generateEmailChangeOtpTemplate` khusus verifikasi perubahan alamat email dengan aksen indigo/keamanan akun.
  - **Antarmuka Pengguna Frontend (Vue 3 + TypeScript)**:
    - Menambahkan modal pengaturan profil (*Profile Settings Modal*) bertema glassmorphism di `frontend/src/components/Dashboard.vue` dengan pemilih avatar 6 preset bot/AI (DiceBear Bottts neutral) dan fallback inisial nama dinamis.
    - Menghubungkan klik avatar profil di navbar desktop dan menu mobile untuk membuka modal pengaturan profil.
    - Menyediakan form input nama lengkap, email, dan kata sandi konfirmasi dengan fitur toggle visibilitas kata sandi.
    - Menampilkan dialog verifikasi kode OTP 6-digit terformat apabila ada perubahan alamat email dengan timer hitung mundur dan penanganan status responsif.
    - Membangun controller composable `frontend/src/controllers/useProfileController.ts` dan DAO `frontend/src/models/userModel.ts` dengan pengetikan TypeScript penuh (`UpdateProfilePayload`, `VerifyEmailChangePayload`).
- **Fitur Pemulihan Kata Sandi Melalui Email dengan Kode OTP (`UC-03`, `SD-03`)**:
  - Mengimplementasikan alur pemulihan kata sandi 2-tahap menggunakan kode OTP 6-digit acak aman via Resend API:
    - Endpoint `POST /api/auth/forgot-password`: Menerima email terdaftar, validasi keberadaan pengguna di database (SRS UC-03 A1 / SD-03 8b), proteksi cooldown 60 detik (`COOLDOWN_ACTIVE`), dan pengiriman email OTP dengan masa aktif 5 menit.
    - Endpoint `POST /api/auth/reset-password`: Menerima kode OTP, validasi panjang kata sandi baru ($\ge 8$ karakter), validasi kata sandi baru harus berbeda dengan kata sandi lama (SRS UC-03 A3), verifikasi kecocokan OTP di tabel `otp_requests` (`context = 'password_reset'`), pembaharuan hash kata sandi (bcrypt), dan penandaan OTP telah digunakan (`is_used = TRUE`).
  - **Mitigasi Keamanan Sesi**: Menghapus seluruh sesi refresh token aktif lama di tabel `user_sessions` saat kata sandi berhasil disetel ulang untuk mencegah penyalahgunaan sesi di perangkat lain yang mungkin telah disusupi.
  - **Template Email Pemulihan Bermerek**: Menambahkan template email HTML responsif khusus pemulihan kata sandi dengan aksen rose/peringatan keamanan pada `backend/src/services/emailService.js`.
  - **Antarmuka UI Form Interaktif**:
    - Menambahkan tombol *"Lupa kata sandi?"* pada form login di `frontend/src/components/Auth.vue`.
    - Menyediakan form 2-tahap responsif dengan input email terdaftar, input kode OTP terformat, input kata sandi baru & konfirmasi dengan toggle visibilitas sandi, serta tombol kirim ulang OTP dinamis dengan timer *cooldown*.
- **Verifikasi Email dengan Kode OTP 6-Digit via Resend API (`UC-01`, `SD-01`)**:
  - Mengimplementasikan alur pendaftaran akun dengan verifikasi email wajib menggunakan Resend API (`resend` SDK) dan kode OTP 6-digit numerik acak aman (`crypto.randomInt`).
  - Menambahkan tabel `otp_requests` pada basis data PostgreSQL (`simpulkata_db`) dengan masa berlaku OTP 5 menit (`expires_at`), status pemakaian (`is_used`), dan indeks optimasi query.
  - Menambahkan kolom status akun `status` (`'PENDING'`, `'ACTIVE'`, `'SUSPENDED'`) pada tabel `users`. Akun baru diinisialisasi dengan status `'PENDING'`.
  - **Opsi B (Instant Login)**: Setelah kode OTP diverifikasi dengan benar, status akun langsung diubah menjadi `'ACTIVE'` dan sistem secara otomatis menerbitkan Access Token JWT (15 menit) serta Refresh Token (7 hari), sehingga pengguna langsung diarahkan masuk ke Dashboard tanpa perlu login manual ulang.
  - **Mekanisme Proteksi & Cooldown**: Mencegah spam dengan memberlakukan jeda waktu (*cooldown*) pengiriman ulang kode OTP selama 60 detik (`COOLDOWN_ACTIVE`), membatalkan (*invalidate*) OTP sebelumnya saat OTP baru diminta, dan mencegah penggunaan ulang kode OTP yang sudah diverifikasi (`is_used = TRUE`).
  - **Antarmuka OTP Interaktif**: Menambahkan komponen tampilan verifikasi OTP responsif pada `frontend/src/components/Auth.vue` dengan input digit terformat, penghitung waktu mundur (*countdown*), tombol kirim ulang OTP dinamis, dan penanganan status `'PENDING'` otomatis saat login.
  - **Email Service & Template Responsif**: Membangun `backend/src/services/emailService.js` dengan template email HTML modern bermerek SimpulKata dan mekanisme fallback logger konsol untuk lingkungan pengujian/development.

### Refactored
- **Migrasi Menyeluruh Backend ke TypeScript (Fastify 5 + Strict Mode)**:
  - Mengonversi seluruh kode sumber backend dari JavaScript (CommonJS) menjadi TypeScript murni (`.ts`).
  - Menyiapkan konfigurasi `backend/tsconfig.json` dengan `target: ES2022`, module resolution `bundler`, dan kompilasi output ke `backend/dist/`.
  - Mengonfigurasi skrip eksekusi modern pada `backend/package.json`: `tsx watch src/server.ts` untuk hot-reload development instan dan `tsc` untuk production build.
  - Membangun layer pengetikan terpusat pada `backend/src/types/`:
    - `user.ts`: Interface entitas `UserRow`, `UserSafe`, `CreateUserDTO`, `UserSessionRow`, `SessionWithUser`.
    - `otp.ts`: Interface entitas `OtpRequestRow`, `CreateOtpDTO`, `OtpCooldownResult`.
    - `transcript.ts`: Interface entitas `TranscriptRow`, `TranscriptStatus`, `CreateTranscriptDTO`, `UpdateCompletedDTO`.
    - `fastify.d.ts`: TypeScript module augmentation untuk decorator `fastify.authenticate` dan payload `@fastify/jwt`.
  - Mengonversi seluruh layer arsitektur backend ke TypeScript:
    - **Database (`src/db.ts`)**: Generic query function `query<T>`, connection pool lifecycle, client transaction handler.
    - **Models (`src/models/*.ts`)**: `userModel.ts`, `sessionModel.ts`, `otpModel.ts`, `transcriptModel.ts`, `index.ts`.
    - **Services (`src/services/*.ts`)**: `emailService.ts` (Resend SDK typed client, template generator, console fallback), `aiService.ts` (Whisper transcription, LLM summarization, duration probe).
    - **Controllers (`src/controllers/*.ts`)**: `authController.ts` (registrasi, login, verifikasi OTP, refresh token, reset password), `audioController.ts` (multipart upload handler, background processing pipeline, history pagination).
    - **Routes & Server (`src/routes/*.ts`, `src/server.ts`)**: Typed Fastify plugins, error handler, not-found handler, startup database health check & background cleaner routines.
  - Menyelaraskan kontainer Docker `backend/Dockerfile` dengan kompilasi otomatis `npm run build` dan eksekusi produksi `node dist/server.js`.
  - Memverifikasi keberhasilan integrasi dengan `npm run type-check` (`tsc --noEmit`, 0 error), `npm run build`, dan pengujian regresi E2E auth 100% lulus.
- **Migrasi Menyeluruh Frontend ke TypeScript (Vue 3 + Vite)**:
  - Mengonversi seluruh kode sumber frontend dari JavaScript (ES Modules) menjadi TypeScript murni (`.ts` & `<script setup lang="ts">`).
  - Menyediakan konfigurasi `tsconfig.json`, `tsconfig.node.json`, dan `env.d.ts` dengan pengetikan ketat (*strict mode*).
  - Membangun sistem interface terpusat pada `frontend/src/types/`: `auth.ts` (entitas `User`, `SessionData`, payload auth & OTP), `audio.ts` (`TranscriptItem`, pagination, `HistoryResponse`, `ProcessAudioResponse`), dan `index.ts`.
  - Mengonversi seluruh lapisan MVC:
    - **Models (`models/*.ts`)**: `authModel.ts`, `audioModel.ts`, `index.ts` dengan pengetikan promise respons API yang eksplisit.
    - **Controllers (`controllers/*.ts`)**: `authController.ts`, `audioController.ts`, `historyController.ts` dengan reactive states dan callback yang sepenuhnya ter-type.
    - **Services & Utils (`services/*.ts`, `utils/*.ts`)**: `apiClient.ts` dengan typed Axios request/response interceptor & queue, `formatters.ts`, `clipboard.ts`, dan `markdown.ts`.
    - **Views (`components/*.vue`, `App.vue`)**: Mengadopsi `<script setup lang="ts">` dengan deklarasi `defineProps` dan `defineEmits` berbasis interface generic.
  - Memverifikasi keberhasilan integrasi dengan `vue-tsc --noEmit` (0 error) dan `vite build`.
- **Adopsi Arsitektur MVC pada Frontend SimpulKata**:
  - Memisahkan logika klien menjadi lapisan modular yang rapi:
    - **Models (`frontend/src/models/`)**: `authModel.js` (komunikasi endpoint autentikasi & pengelolaan sesi `localStorage`) dan `audioModel.js` (unggah audio, polling status transkrip, riwayat).
    - **Controllers (`frontend/src/controllers/`)**: `useAuthController.js` (state form login/register & alur auth), `useAudioController.js` (state upload, drag-and-drop, timer, polling asinkron, dan display hasil), dan `useHistoryController.js` (state pagination riwayat, filter status, seleksi item).
    - **Services (`frontend/src/services/`)**: `apiClient.js` (konfigurasi Axios terpusat dengan interceptor Bearer token dan Refresh Token Rotation otomatis).
    - **Utils (`frontend/src/utils/`)**: Ekstraksi fungsi bantuan independen: `formatters.js` (durasi, ukuran file, tanggal, badge), `clipboard.js` (salin teks dengan fallback textarea), dan `markdown.js` (parser Markdown dengan sanitasi DOMPurify).
    - **Views (`frontend/src/components/`)**: Menyederhanakan berkas komponen UI (`Auth.vue`, `Dashboard.vue`, `App.vue`) sehingga hanya berfokus pada render antarmuka dan *event binding* deklaratif.
- **Adopsi Arsitektur MVC pada Backend SimpulKata**:
  - Mengekstraksi seluruh query SQL langsung (*raw database queries*) dari controllers ke lapisan Data Access Object (DAO) / Model terdedikasi di `backend/src/models/`:
    - `userModel.js`: Enkapsulasi seluruh operasi tabel `users` (`findByEmail`, `findById`, `create`, `getBalance`, `reserveBalance`, `refundBalance`).
    - `sessionModel.js`: Enkapsulasi seluruh operasi tabel `user_sessions` (`create`, `findByRefreshToken`, `rotate`, `deleteByRefreshToken`, `deleteByUserId`, `deleteExpired`).
    - `transcriptModel.js`: Enkapsulasi seluruh operasi tabel `transcripts` (`create`, `findByIdAndUserId`, `updateRawText`, `updateCompleted`, `updateFailed`, `countHistory`, `findHistory`, `cleanupHangingProcessing`).
  - Mengonversi `backend/src/controllers/authController.js` dan `backend/src/controllers/audioController.js` menjadi Controller berbasis class bersih yang hanya berfokus pada validasi input HTTP, status code respons, dan orkestrasi service/model.
  - Memperbarui startup cleanup di `backend/src/server.js` untuk memanfaatkan `transcriptModel.cleanupHangingProcessing()` dan `sessionModel.deleteExpired()`.
  - Menjaga paritas fungsionalitas dan kompatibilitas API 100% tanpa mengubah kontrak payload/respons rute yang sudah ada.

### Security
- **Mekanisme Dual-Token & Rotasi Sesi (RTR)**: Memperpendek masa aktif Access Token JWT dari 7 hari menjadi 15 menit untuk memitigasi risiko penyadapan token, didukung oleh Refresh Token Rotation (RTR) di setiap pembaruan sesi yang dicatat pada tabel `user_sessions`.
- **Validasi Kunci Rahasia JWT Wajib & Hapus Fallback Default (`CR-01`)**: Menghapus fallback hardcoded `JWT_SECRET` di [`backend/src/server.js`](file:///home/kevin007/proyek/ippl/simpulkata/backend/src/server.js). Server kini memvalidasi dan mewajibkan variabel lingkungan `JWT_SECRET` serta menghentikan startup jika bernilai kosong atau nilai default yang tidak aman.
- **Sanitasi XSS pada Rangkuman AI dengan DOMPurify (`CR-05`)**: Mengintegrasikan pustaka `dompurify` pada [`frontend/src/components/Dashboard.vue`](file:///home/kevin007/proyek/ippl/simpulkata/frontend/src/components/Dashboard.vue) untuk membersihkan seluruh tag berbahaya dari output LLM sebelum dirender dengan `v-html`.
- **Upgrade Base Image Docker ke Node.js 24 LTS (`node:24-alpine`)**: Memperbarui base image pada `backend/Dockerfile` dan `frontend/Dockerfile` dari `node:20-alpine` (yang telah mencapai masa End-of-Life) menjadi `node:24-alpine` (Active LTS). Pembaruan ini memastikan penambalan seluruh kerentanan keamanan (*vulnerabilities*) Node.js core terbaru serta menyelaraskan paritas versi runtime antara kontainer Docker dan host developer.

### Fixed
- **Urutan Evaluasi Validasi OTP Reset Kata Sandi & Mitigasi Password Oracle (`SD-03 Langkah 18-20`)**: Memperbaiki urutan pemeriksaan pada [`backend/src/controllers/authController.js`](file:///home/kevin007/proyek/ippl/simpulkata/backend/src/controllers/authController.js) agar validitas kode OTP selalu diverifikasi terlebih dahulu sebelum membandingkan kata sandi baru dengan kata sandi lama. Hal ini mencegah celah keamanan *password enumeration / oracle* (di mana penyerang dapat menebak kata sandi lama pengguna tanpa perlu memiliki kode OTP valid) dan memastikan pesan kesalahan *"OTP tidak valid atau sudah kadaluarsa"* ditampilkan dengan tepat saat OTP salah.
- **Pencegahan Timeout Cloudflare 100 Detik melalui Pemrosesan Asinkron (`CR-06`, `TC-TRS-011`)**: Mengubah alur pemrosesan audio pada [`backend/src/controllers/audioController.js`](file:///home/kevin007/proyek/ippl/simpulkata/backend/src/controllers/audioController.js) menjadi asinkron dengan langsung mengembalikan respons `202 Accepted` bersama `transcript_id` dalam 1–2 detik setelah berkas tervalidasi dan kuota direservasi secara atomik. Frontend memantau status secara berkala (*polling*) sehingga audio berdurasi panjang (> 20 menit) tidak lagi terputus oleh batas waktu 100 detik (*HTTP 524 Timeout*) Cloudflare Tunnel.
- **Validasi Tipe Data Input Autentikasi (`CR-17`)**: Menambahkan validasi tipe data string ketat pada `email` dan `password` di [`backend/src/controllers/authController.js`](file:///home/kevin007/proyek/ippl/simpulkata/backend/src/controllers/authController.js) untuk mencegah uncaught exception (`500 Internal Server Error`) saat menerima payload non-string (misal integer/boolean).
- **Fallback Salin Teks pada Koneksi Non-HTTPS / HTTP LAN (`CR-14`)**: Menambahkan fallback berbasis elemen textarea sementara dan `document.execCommand('copy')` pada tombol "Salin Teks" di [`frontend/src/components/Dashboard.vue`](file:///home/kevin007/proyek/ippl/simpulkata/frontend/src/components/Dashboard.vue) ketika API `navigator.clipboard` tidak tersedia di konteks non-aman (*insecure context* seperti akses IP LAN).
- **Empty State & Reset Filter Riwayat Transkripsi (`CR-12`)**: Memperbaiki urutan evaluasi kondisi empty state riwayat pada `Dashboard.vue` sehingga filter (misal: "Gagal") yang tidak memiliki data menampilkan status kosong kontekstual *"Tidak ada data riwayat dengan status ini"* beserta tombol *"Reset Filter"*, bukan status kosong global.
- **Preservasi Hash Anchor Halaman Beranda saat Pengguna Login (`CR-11`)**: Memperbaiki routing hash di [`frontend/src/App.vue`](file:///home/kevin007/proyek/ippl/simpulkata/frontend/src/App.vue) sehingga navigasi ke anchor beranda (seperti `#fitur`, `#faq`, `#alur-kerja`, `#biaya`) tidak lagi memaksa pengalihan (*forced redirect*) ke `#dashboard` bagi pengguna yang sedang memiliki sesi login aktif.
- **Debouncing Peringatan Sesi Kedaluwarsa (`CR-13`)**: Menambahkan flag `isSessionExpiredAlertShowing` pada interceptor Axios di `App.vue` untuk mencegah pemanggilan ganda popup `alert()` saat beberapa request paralel menerima status `401 Unauthorized` secara bersamaan.
- **Pesan Kesalahan Autentikasi Ramah Pengguna (`CR-15`)**: Mengganti tampilan pesan kesalahan teknis Axios mentah pada [`frontend/src/components/Auth.vue`](file:///home/kevin007/proyek/ippl/simpulkata/frontend/src/components/Auth.vue) dengan pesan Bahasa Indonesia yang ramah dan jelas saat terjadi kegagalan jaringan atau respons server.
- **Penyelamatan Transkripsi Whisper & Penanganan Audio Hening (`CR-08`)**: Menyimpan `raw_text` transkripsi langsung ke database begitu Whisper selesai agar hasil transkripsi tidak hilang ketika layanan perangkum LLM mengalami timeout atau gangguan. Menangani audio tanpa ucapan/hening dengan pesan ramah HTTP 422 dan pengembalian (*refund*) kuota secara otomatis.
- **Sanitasi Parameter Query Riwayat (`CR-07`)**: Memperbaiki validasi `page` dan `limit` pada `/api/history` menggunakan `Number.isFinite` dengan fallback angka aman (mencegah `NaN` ke query SQL OFFSET), serta penanganan aman terhadap parameter filter array `status`.
- **Pembersihan Record Menggantung saat Startup (`CR-19`)**: Menambahkan pembersihan otomatis transkrip berstatus `'processing'` saat server booting/restart agar status riwayat tidak berkedip selamanya akibat restart kontainer.
- **Peningkatan Observabilitas Error Logging (`CR-09`)**: Memperbaiki pemanggilan logger Pino di [`backend/src/server.js`](file:///home/kevin007/proyek/ippl/simpulkata/backend/src/server.js) dengan menyertakan objek error `{ err }` lengkap saat startup dan health check database.
- **Reservasi Kuota Atomik & Pencegahan Race Condition (`CR-03`)**: Memperbaiki pemotongan kuota di [`backend/src/controllers/audioController.js`](file:///home/kevin007/proyek/ippl/simpulkata/backend/src/controllers/audioController.js) dengan query reservasi atomik (`UPDATE users SET balance = balance - $1 WHERE id = $2 AND balance >= $1`) di awal proses sebelum memanggil AI, dan mekanisme pengembalian (*refund*) otomatis jika proses transkripsi/rangkuman gagal.
- **Penolakan Berkas Audio Rusak / Durasi 0 & Fallback `ffprobe` (`CR-02`)**: Memperbaiki pembacaan durasi pada [`backend/src/services/aiService.js`](file:///home/kevin007/proyek/ippl/simpulkata/backend/src/services/aiService.js) dengan fallback `ffprobe` ketika metadata header VBR rusak, serta menolak langsung berkas dengan durasi `<= 0` pada [`backend/src/controllers/audioController.js`](file:///home/kevin007/proyek/ippl/simpulkata/backend/src/controllers/audioController.js) untuk mencegah konsumsi AI tanpa pemotongan kuota.
- **Pembersihan Berkas Konversi Parsial (`CR-10`)**: Menambahkan pembersihan berkas sisa `.converted.mp3` di blok catch fungsi `convertAudioToMp3` pada `aiService.js`.
- **Pesan Batas Unggah Dinamis (`CR-18`)**: Mengubah pesan penolakan 413 pada `audioController.js` agar membaca konfigurasi `MAX_UPLOAD_SIZE_MB` secara dinamis.
- **Network Error saat Akses Eksternal & Cloudflare Tunnel**: Memperbaiki kegagalan koneksi (*Network Error*) saat proses login, registrasi, dan pemrosesan audio ketika aplikasi diakses melalui Cloudflare Tunnel (HTTPS) maupun jaringan LAN. Masalah ini disebabkan oleh pemanggilan URL backend yang di-hardcode ke `http://localhost:3000` sehingga diblokir oleh kebijakan keamanan peramban (*Mixed Content Policy*) dan mengarahkan koneksi ke mesin klien pengguna.

### Added
- **Tabel `user_sessions` & Endpoint Refresh Token (`referensi/erd.puml`)**: Mengimplementasikan tabel `user_sessions` di basis data PostgreSQL sesuai diagram ERD untuk mencatat `refresh_token`, `ip_address`, `user_agent`, dan `expires_at`. Menambahkan endpoint `POST /api/auth/refresh` untuk rotasi sesi dan `POST /api/auth/logout` untuk mencabut sesi. Menambahkan Axios response interceptor otomatis di frontend yang merefresh token secara transparan saat menerima status 401 tanpa memutuskan sesi pengguna.
- **Endpoint Status Transkrip & Polling Asinkron (`CR-06`)**: Menambahkan endpoint `GET /api/transcripts/:id` pada [`backend/src/routes/audio.js`](file:///home/kevin007/proyek/ippl/simpulkata/backend/src/routes/audio.js) dan [`backend/src/controllers/audioController.js`](file:///home/kevin007/proyek/ippl/simpulkata/backend/src/controllers/audioController.js) dengan autentikasi JWT dan proteksi IDOR, serta fungsi polling `pollTranscript()` pada [`frontend/src/components/Dashboard.vue`](file:///home/kevin007/proyek/ippl/simpulkata/frontend/src/components/Dashboard.vue). Mendukung pula mode sinkron melalui parameter query `?sync=true` untuk fleksibilitas integrasi.
- **Indikator Kuota Responsif pada Mobile Header (`CR-16`)**: Menambahkan badge informasi sisa kuota (`⏱️ Xm Ys`) pada navigasi atas di [`frontend/src/components/Dashboard.vue`](file:///home/kevin007/proyek/ippl/simpulkata/frontend/src/components/Dashboard.vue) khusus untuk tampilan layar kecil (viewport `< 640px`) agar pengguna mobile tetap dapat memantau saldo kuota tanpa harus membuka sidebar.
- **Vite Reverse Proxy (`/api`)**: Menambahkan konfigurasi reverse proxy pada `frontend/vite.config.js` untuk meneruskan seluruh lalu lintas permintaan dengan prefix `/api` ke container backend secara internal (`http://backend:3000` di lingkungan Docker, atau fallback ke `http://localhost:3000` saat development lokal).
- **Konfigurasi `BACKEND_URL` di Docker Compose**: Menambahkan environment variable `BACKEND_URL=http://backend:3000` pada service `frontend` di `docker-compose.yml`.
- **Dukungan Base URL Dinamis pada Axios**: Menambahkan konfigurasi `axios.defaults.baseURL` pada `frontend/src/main.js` yang mendukung environment variable `VITE_API_BASE_URL` dengan fallback ke *relative URL* (`''`).

### Changed
- **Migrasi Endpoint API ke Relative Path**:
  - `frontend/src/components/Auth.vue`: Mengubah endpoint login (`/api/auth/login`) dan registrasi (`/api/auth/register`) dari URL absolut `http://localhost:3000` menjadi relative path.
  - `frontend/src/components/Dashboard.vue`: Mengubah endpoint data profil pengguna (`/api/auth/me`), riwayat transkripsi (`/api/history`), dan unggah audio (`/api/process-audio`) menjadi relative path.
