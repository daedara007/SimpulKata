<template>
  <div>
    <!-- Bottom Call To Action Banner -->
    <section class="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div class="rounded-3xl bg-gradient-to-r from-indigo-900/60 via-purple-900/50 to-slate-900/80 border border-indigo-500/30 p-8 sm:p-14 text-center space-y-6 relative overflow-hidden backdrop-blur-xl shadow-2xl">
        <div class="max-w-2xl mx-auto space-y-4">
          <h3 class="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Siap Menghemat Waktu Dokumentasi Anda?
          </h3>
          <p class="text-sm sm:text-base text-slate-300">
            Daftarkan diri Anda sekarang dan dapatkan kuota transkripsi gratis 30 menit langsung di akun Anda.
          </p>
        </div>

        <button
          type="button"
          class="py-3.5 px-8 rounded-2xl font-bold text-sm sm:text-base text-white bg-indigo-600 hover:bg-indigo-500 shadow-xl shadow-indigo-600/40 hover:scale-[1.02] active:scale-[0.98] transition-all inline-flex items-center gap-2 cursor-pointer"
          @click="handlePrimaryCTA"
        >
          <span>{{ isAuthenticated ? 'Buka Dashboard Sekarang' : 'Daftar Akun Gratis Sekarang' }}</span>
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </div>
    </section>

    <!-- Footer Bar -->
    <footer class="border-t border-slate-900 py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
      <div class="flex items-center gap-2">
        <img
          src="/logo.png"
          alt="SimpulKata Logo"
          class="w-6 h-6 rounded-lg object-cover"
        />
        <span class="font-semibold text-slate-300">SimpulKata</span>
        <span>&bull;</span>
        <span>Platform Transkripsi & Rangkuman AI</span>
      </div>
      <div class="flex flex-wrap items-center justify-center gap-3">
        <RouterLink to="/ketentuan" class="text-slate-400 hover:text-indigo-300 transition-colors">
          Ketentuan Layanan
        </RouterLink>
        <span>&bull;</span>
        <RouterLink to="/privasi" class="text-slate-400 hover:text-indigo-300 transition-colors">
          Kebijakan Privasi
        </RouterLink>
        <span>&bull;</span>
        <p>&copy; 2026 SimpulKata. Hak Cipta Dilindungi.</p>
        <span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
          v1.1.0
        </span>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  isAuthenticated: boolean;
}>();

const emit = defineEmits<{
  (e: 'navigate', view: string, tab?: string): void;
}>();

function handlePrimaryCTA() {
  if (props.isAuthenticated) {
    emit('navigate', 'dashboard');
  } else {
    emit('navigate', 'auth', 'register');
  }
}
</script>

