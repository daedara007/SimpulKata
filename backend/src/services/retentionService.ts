/**
 * services/retentionService.ts - Layanan Penjadwalan Retensi & Privasi Data Transkrip
 *
 * Menghapus rekaman transkrip lama secara berkala di level backend berdasarkan
 * variabel lingkungan TRANSCRIPT_RETENTION_DAYS (default: 7 hari).
 */

import { transcriptModel } from '../models/transcriptModel';
import { logService } from './logService';

export const DEFAULT_TRANSCRIPT_RETENTION_DAYS = 7;
export const RETENTION_CHECK_INTERVAL_MS = 5 * 60 * 1000; // Setiap 5 menit

interface RetentionLogger {
  info: (msg: string) => void;
  warn: (obj: unknown, msg: string) => void;
}

/**
 * Membaca jumlah hari retensi transkrip dari environment variable.
 * Nilai <= 0 menonaktifkan penghapusan otomatis.
 */
export function getTranscriptRetentionDays(): number {
  const raw = process.env.TRANSCRIPT_RETENTION_DAYS;
  if (raw === undefined || raw.trim() === '') {
    return DEFAULT_TRANSCRIPT_RETENTION_DAYS;
  }

  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) {
    return DEFAULT_TRANSCRIPT_RETENTION_DAYS;
  }

  return parsed <= 0 ? 0 : parsed;
}

/**
 * Menjalankan satu siklus pembersihan transkrip yang melewati masa retensi.
 */
export async function runTranscriptRetentionCleanup(logger?: RetentionLogger): Promise<number> {
  const retentionDays = getTranscriptRetentionDays();
  if (retentionDays <= 0) {
    return 0;
  }

  try {
    const deletedCount = await transcriptModel.deleteOlderThanDays(retentionDays);
    if (deletedCount > 0) {
      const msg = `[Retention] Menghapus ${deletedCount} transkrip yang lebih lama dari ${retentionDays} hari demi privasi pengguna.`;
      logger?.info(msg);
      try {
        await logService.info(
          'SYSTEM',
          `Pembersihan otomatis retensi privasi menghapus ${deletedCount} transkrip (> ${retentionDays} hari).`
        );
      } catch {
        // Kegagalan pencatatan log sistem tidak boleh menggagalkan siklus cleanup
      }
    }
    return deletedCount;
  } catch (err) {
    logger?.warn({ err }, '[Retention] Gagal menjalankan pembersihan retensi transkrip');
    return 0;
  }
}

/**
 * Mengaktifkan scheduler periodik pembersihan retensi transkrip di backend.
 */
export function startRetentionScheduler(logger?: RetentionLogger): NodeJS.Timeout {
  const retentionDays = getTranscriptRetentionDays();
  if (retentionDays > 0) {
    logger?.info(
      `[Retention] Penjadwalan hapus otomatis transkrip aktif (retensi: ${retentionDays} hari, cek tiap 5 menit).`
    );
  } else {
    logger?.info('[Retention] Penjadwalan hapus otomatis transkrip dinonaktifkan (TRANSCRIPT_RETENTION_DAYS <= 0).');
  }

  const timer = setInterval(() => {
    void runTranscriptRetentionCleanup(logger);
  }, RETENTION_CHECK_INTERVAL_MS);

  timer.unref();
  return timer;
}
