<template>
  <div class="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-indigo-500/30 selection:text-indigo-200 flex flex-col">
    <!-- Top Header Sederhana -->
    <header class="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-30">
      <div class="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <RouterLink to="/" class="flex items-center gap-2.5 group">
          <img
            src="/logo.png"
            alt="SimpulKata Logo"
            class="w-8 h-8 rounded-xl object-cover border border-indigo-500/20"
          />
          <span class="text-base font-bold text-white tracking-tight">
            Simpul<span class="text-indigo-400">Kata</span>
          </span>
        </RouterLink>

        <RouterLink
          to="/"
          class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span>Kembali ke Beranda</span>
        </RouterLink>
      </div>
    </header>

    <!-- Konten Dokumen Kebijakan Privasi -->
    <main class="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div class="space-y-3 pb-8 border-b border-slate-800/80">
        <h1 class="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Kebijakan Privasi
        </h1>
        <p class="text-xs sm:text-sm text-slate-400">
          Terakhir diperbarui: Desember 2026
        </p>
      </div>

      <div class="space-y-8 text-sm sm:text-[15px] text-slate-300 leading-relaxed">
        <section class="space-y-2.5">
          <h2 class="text-lg font-bold text-white">1. Ikhtisar</h2>
          <p>
            SimpulKata menghormati privasi Anda dan berkomitmen melindungi data pribadi, rekaman suara, serta hasil transkripsi Anda. Dokumen ini menjelaskan secara ringkas bagaimana data dikumpulkan, diproses sementara, dan dihapus secara otomatis.
          </p>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-bold text-white">2. Data yang Kami Kumpulkan</h2>
          <ul class="list-disc pl-5 space-y-1.5 text-slate-300">
            <li><strong class="text-white">Informasi Akun:</strong> nama lengkap, alamat email, dan kata sandi terenkripsi untuk keperluan autentikasi dan isolasi akun.</li>
            <li><strong class="text-white">Data Penggunaan &amp; Kuota:</strong> catatan saldo kuota dalam satuan detik, riwayat mutasi kuota, dan riwayat pembelian paket.</li>
            <li><strong class="text-white">Konten Audio &amp; Transkrip:</strong> berkas audio yang diunggah/direkam serta hasil teks transkripsi dan rangkuman yang dihasilkan.</li>
          </ul>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-bold text-white">3. Pemrosesan Audio &amp; Penghapusan Otomatis</h2>
          <p>
            Berkas audio yang Anda unggah atau rekam hanya disimpan sementara di server selama proses transkripsi berlangsung. Segera setelah proses selesai atau gagal, berkas audio fisik akan <strong class="text-white">langsung dihapus secara permanen</strong> dari penyimpanan server.
          </p>
          <p>
            Konten suara dan teks hanya dikirim ke layanan pemrosesan kecerdasan buatan saat Anda secara aktif menjalankan proses transkripsi atau perangkuman, serta tidak dibagikan kepada pengguna lain.
          </p>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-bold text-white">4. Masa Retensi Hasil Transkrip</h2>
          <p v-if="retentionDays > 0">
            Untuk menjaga privasi percakapan Anda, hasil teks transkripsi dan rangkuman hanya disimpan sementara di riwayat akun selama <strong class="text-indigo-300">{{ retentionDays }} hari</strong> sejak dibuat. Setelah batas waktu tersebut berakhir, sistem menghapus data transkrip secara otomatis dari basis data.
          </p>
          <p v-else>
            Hasil teks transkripsi dan rangkuman tersimpan di riwayat akun Anda hingga Anda memutuskan untuk menghapusnya.
          </p>
          <p>
            Pastikan Anda menyalin atau mengunduh hasil transkrip dan rangkuman penting sebelum masa simpan berakhir.
          </p>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-bold text-white">5. Keamanan &amp; Isolasi Data</h2>
          <p>
            Setiap riwayat transkrip dan mutasi kuota terisolasi per akun sehingga hanya dapat diakses oleh pemilik akun yang terautentikasi. Kata sandi disimpan dalam bentuk hash terenkripsi standar industri, dan seluruh akses API privat dilindungi validasi sesi pengguna.
          </p>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-bold text-white">6. Kontrol &amp; Hak Pengguna</h2>
          <p>
            Anda dapat meninjau, menyalin, mengunduh, maupun menghapus setiap item riwayat transkripsi secara manual kapan saja melalui halaman Riwayat tanpa harus menunggu penghapusan otomatis.
          </p>
        </section>
      </div>
    </main>

    <!-- Footer Minimal -->
    <footer class="border-t border-slate-900 py-8 px-4 sm:px-6 text-center text-xs text-slate-500">
      <div class="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <span>&copy; 2026 SimpulKata. Hak Cipta Dilindungi.</span>
        <div class="flex items-center gap-4">
          <RouterLink to="/ketentuan" class="text-slate-400 hover:text-white transition-colors">
            Ketentuan Layanan
          </RouterLink>
          <RouterLink to="/" class="text-slate-400 hover:text-white transition-colors">
            Beranda
          </RouterLink>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import apiClient from '../services/apiClient';
import { DEFAULT_RETENTION_DAYS } from '../utils';

const retentionDays = ref<number>(DEFAULT_RETENTION_DAYS);

onMounted(async () => {
  try {
    const res = await apiClient.get<{ retentionDays?: number }>('/api/health');
    if (typeof res.data?.retentionDays === 'number' && Number.isFinite(res.data.retentionDays)) {
      retentionDays.value = res.data.retentionDays;
    }
  } catch {
    // Gunakan fallback bawaan apabila endpoint health belum dapat dijangkau
  }
});
</script>
