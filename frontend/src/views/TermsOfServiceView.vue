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

    <!-- Konten Dokumen Ketentuan Layanan -->
    <main class="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div class="space-y-3 pb-8 border-b border-slate-800/80">
        <h1 class="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Ketentuan Layanan
        </h1>
        <p class="text-xs sm:text-sm text-slate-400">
          Terakhir diperbarui: Desember 2026
        </p>
      </div>

      <div class="space-y-8 text-sm sm:text-[15px] text-slate-300 leading-relaxed">
        <section class="space-y-2.5">
          <h2 class="text-lg font-bold text-white">1. Penerimaan Ketentuan</h2>
          <p>
            Dengan mengakses, mendaftar, atau menggunakan layanan SimpulKata, Anda menyetujui untuk terikat oleh Ketentuan Layanan ini beserta
            <RouterLink to="/privasi" class="text-indigo-400 hover:text-indigo-300 underline">
              Kebijakan Privasi
            </RouterLink>
            yang berlaku. Apabila Anda tidak menyetujui ketentuan ini, harap hentikan penggunaan layanan.
          </p>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-bold text-white">2. Deskripsi Layanan</h2>
          <p>
            SimpulKata menyediakan layanan transkripsi suara ke teks dan perangkuman percakapan berbasis kecerdasan buatan. Hasil transkripsi dan rangkuman disediakan sebagai alat bantu dokumentasi sehingga Anda tetap bertanggung jawab meninjau akurasinya sebelum digunakan untuk kebutuhan resmi.
          </p>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-bold text-white">3. Akun &amp; Tanggung Jawab Pengguna</h2>
          <ul class="list-disc pl-5 space-y-1.5 text-slate-300">
            <li>Anda wajib memberikan informasi yang benar saat mendaftar dan menjaga kerahasiaan kata sandi akun Anda.</li>
            <li>Anda bertanggung jawab penuh atas seluruh aktivitas serta berkas audio yang diunggah melalui akun Anda.</li>
            <li>Pengguna dilarang mencoba mengakses akun pihak lain, memanipulasi sistem kuota, atau mengganggu kestabilan server.</li>
          </ul>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-bold text-white">4. Kuota, Pembayaran &amp; Retensi Data</h2>
          <p>
            Penggunaan fitur transkripsi dihitung berdasarkan durasi aktual rekaman dalam satuan detik. Pemeriksaan saldo kuota dilakukan sebelum pemrosesan dimulai, dan kuota tidak akan terpotong apabila berkas gagal divalidasi.
          </p>
          <p v-if="retentionDays > 0">
            Berkas audio asli langsung dihapus setelah proses selesai, sedangkan hasil teks transkrip dan rangkuman hanya disimpan sementara di riwayat akun selama <strong class="text-indigo-300">{{ retentionDays }} hari</strong> sebelum dihapus otomatis oleh sistem.
          </p>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-bold text-white">5. Hak Kekayaan Intelektual &amp; Konten</h2>
          <p>
            Anda tetap memegang hak penuh atas rekaman audio maupun hasil transkrip milik Anda. Anda menjamin bahwa rekaman yang diproses di SimpulKata tidak melanggar hukum, privasi pihak ketiga, maupun hak cipta yang berlaku.
          </p>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-bold text-white">6. Batasan Tanggung Jawab &amp; Perubahan</h2>
          <p>
            SimpulKata berupaya menjaga keandalan sistem sebaik mungkin, namun layanan disediakan sebagaimana adanya (<em>as is</em>) dan tidak bertanggung jawab atas kerugian tidak langsung akibat gangguan jaringan, layanan pihak ketiga, atau keterlambatan pengunduhan data sebelum masa retensi berakhir. Ketentuan ini dapat diperbarui sewaktu-waktu sesuai pengembangan layanan.
          </p>
        </section>
      </div>
    </main>

    <!-- Footer Minimal -->
    <footer class="border-t border-slate-900 py-8 px-4 sm:px-6 text-center text-xs text-slate-500">
      <div class="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <span>&copy; 2026 SimpulKata. Hak Cipta Dilindungi.</span>
        <div class="flex items-center gap-4">
          <RouterLink to="/privasi" class="text-slate-400 hover:text-white transition-colors">
            Kebijakan Privasi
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
