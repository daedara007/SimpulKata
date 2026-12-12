<template>
  <div class="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4 py-12 font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
    <div class="w-full max-w-md p-8 rounded-3xl bg-slate-900/75 border border-slate-800 shadow-2xl backdrop-blur-xl text-center space-y-6">
      <div class="space-y-2">
        <p class="text-5xl sm:text-6xl font-black tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
          404
        </p>
        <h1 class="text-xl sm:text-2xl font-bold text-white">
          Halaman Tidak Ditemukan
        </h1>
        <p class="text-xs sm:text-sm text-slate-400 leading-relaxed">
          Halaman yang Anda cari tidak tersedia atau alamat URL salah.
        </p>
      </div>

      <div>
        <RouterLink
          to="/"
          class="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-600/25 transition-all cursor-pointer"
        >
          Kembali ke Beranda
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Halaman 404 sederhana
</script>
