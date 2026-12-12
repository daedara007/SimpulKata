/**
 * controllers/audioController.ts - Controller Pemrosesan Audio & Riwayat (MVC Architecture)
 *
 * Mengimplementasikan orkestrasi:
 * - UC-07: Mengunggah berkas audio (SD-07)
 * - UC-09: Memproses audio menjadi transkrip (SD-09)
 * - UC-10: Merangkum transkrip audio (SD-10)
 * - UC-11: Melihat riwayat transkripsi (SD-11)
 *
 * Menggunakan:
 * - UserModel (models/userModel.ts)
 * - TranscriptModel (models/transcriptModel.ts)
 * - AiService (services/aiService.ts)
 */

import { FastifyRequest, FastifyReply } from 'fastify';
import fs from 'fs';
import path from 'path';
import { pipeline } from 'stream/promises';
import { userModel, transcriptModel, quotaMutationModel, formatDurationDisplay } from '../models';
import aiService from '../services/aiService';
import { logService } from '../services/logService';
import { getTranscriptRetentionDays, runTranscriptRetentionCleanup } from '../services/retentionService';

// Daftar ekstensi audio yang didukung (sesuai SRS UC-07 & UC-08)
const ALLOWED_EXTENSIONS = new Set(['.mp3', '.wav', '.m4a', '.webm', '.ogg']);

// Direktori penyimpanan berkas sementara
const UPLOAD_DIR = path.resolve(__dirname, '../../storage/uploads');

/**
 * Helper untuk menghapus file sementara dari disk dengan aman (Rule 3)
 */
export async function safeUnlink(filePath: string | null): Promise<void> {
  if (filePath && fs.existsSync(filePath)) {
    try {
      await fs.promises.unlink(filePath);
      console.log(`[AudioController] File sementara dibersihkan: ${filePath}`);
    } catch (err: any) {
      console.warn(`[AudioController] Gagal menghapus file sementara: ${err.message}`);
    }
  }
}

export interface PipelineParams {
  transcriptId: string;
  savedFilePath: string;
  durationSeconds: number;
  userId: string | null;
}

/**
 * Pipeline pemrosesan transkripsi Whisper dan perangkum LLM
 * Dapat dijalankan secara asinkron di latar belakang (CR-06) atau sinkron
 */
export async function runTranscriptionPipeline({
  transcriptId,
  savedFilePath,
  durationSeconds,
  userId,
}: PipelineParams): Promise<any> {
  let isQuotaReserved = true;

  try {
    console.log(`[AudioPipeline] Memulai transkripsi Whisper untuk transcript: ${transcriptId}...`);
    const { text: rawText } = await aiService.transcribeAudio(savedFilePath, durationSeconds);

    // 1. Validasi hasil transkripsi (CR-08, TC-TRS-005: Audio hening / tanpa ucapan)
    if (!rawText || !rawText.trim()) {
      await safeUnlink(savedFilePath);

      // Kembalikan kuota karena tidak ada ucapan terdeteksi
      if (userId && durationSeconds > 0) {
        const newBal = await userModel.refundBalance(userId, durationSeconds);
        isQuotaReserved = false;
        try {
          await quotaMutationModel.recordMutation({
            userId,
            type: 'CREDIT',
            amountSeconds: durationSeconds,
            balanceBefore: newBal - durationSeconds,
            balanceAfter: newBal,
            description: `Pengembalian Kuota (Audio Hening / Tanpa Ucapan) (+${formatDurationDisplay(durationSeconds)})`,
            referenceType: 'REFUND',
            referenceId: transcriptId,
          });
        } catch (mErr: any) {
          console.warn('[AudioPipeline] Gagal mencatat mutasi refund:', mErr.message);
        }
        console.log(`[AudioPipeline] Kuota dikembalikan karena audio hening (tidak ada ucapan)`);
      }

      await transcriptModel.updateFailed(transcriptId, {
        rawText: '(Tidak ada ucapan yang terdeteksi)',
        summaryText: 'Tidak ada ucapan atau percakapan yang terdeteksi dalam rekaman audio ini. Kuota telah dikembalikan.',
      });

      const error: any = new Error('Tidak ada ucapan atau percakapan yang terdeteksi dalam rekaman audio ini.');
      error.code = 'NO_SPEECH_DETECTED';
      error.statusCode = 422;
      throw error;
    }

    // 2. Simpan raw_text segera setelah Whisper selesai agar transkrip tidak hilang jika LLM gagal (CR-08, TC-SUM-004, TC-SUM-006)
    await transcriptModel.updateRawText(transcriptId, rawText);

    // 3. Buat rangkuman teks menggunakan Hugging Face LLM (dengan penanganan gracefully)
    console.log(`[AudioPipeline] Memulai pembuatan rangkuman teks untuk transcript: ${transcriptId}...`);
    let summaryText = '';
    let tokensUsed = 0;
    let summaryWarning: string | null = null;

    try {
      const summaryResult = await aiService.summarizeText(rawText);
      summaryText = summaryResult.summary;
      tokensUsed = summaryResult.tokens_used;
    } catch (sumErr: any) {
      console.warn(`[AudioPipeline] Gagal membuat rangkuman teks untuk transcript ${transcriptId}:`, sumErr.message);
      logService.warn('AI_SERVICE', `Pembuatan rangkuman fallback untuk transkrip ${transcriptId}: ${sumErr.message}`);
      summaryWarning = sumErr.message || 'Layanan rangkuman AI sedang tidak tersedia.';
      summaryText = `*(Rangkuman otomatis belum tersedia: Layanan perangkuman AI sedang mengalami kendala sementara. Transkripsi lengkap telah berhasil disimpan.)*`;
    }

    // 4. Update status transkrip menjadi 'completed' via TranscriptModel
    await transcriptModel.updateCompleted(transcriptId, {
      rawText,
      summaryText,
      durationSeconds,
      tokensUsed,
    });

    // 5. Hapus file audio fisik dari server (sesuai sequence SD-09 step 16 & Rule 3)
    await safeUnlink(savedFilePath);
    logService.info('AI_SERVICE', `Transkripsi & rangkuman berhasil selesai untuk transkrip: ${transcriptId} (${durationSeconds}s, ${tokensUsed} token)`);

    return {
      transcript_id: transcriptId,
      raw_text: rawText,
      summary_text: summaryText,
      duration_seconds: durationSeconds,
      tokens_used: tokensUsed,
      ...(summaryWarning ? { warning: summaryWarning } : {}),
    };
  } catch (error: any) {
    console.error(`[AudioPipeline] Error saat memproses pipeline transcript ${transcriptId}:`, error);
    logService.error('AI_SERVICE', `Kegagalan pemrosesan AI pada transkrip ${transcriptId}: ${error.message}`, error);

    // Bersihkan berkas fisik
    await safeUnlink(savedFilePath);

    // Kembalikan reservasi kuota jika pemrosesan gagal (CR-03 Refund)
    if (isQuotaReserved && error.code !== 'NO_SPEECH_DETECTED' && userId && durationSeconds > 0) {
      try {
        const newBal = await userModel.refundBalance(userId, durationSeconds);
        try {
          await quotaMutationModel.recordMutation({
            userId,
            type: 'CREDIT',
            amountSeconds: durationSeconds,
            balanceBefore: newBal - durationSeconds,
            balanceAfter: newBal,
            description: `Pengembalian Kuota (Transkripsi Gagal) (+${formatDurationDisplay(durationSeconds)})`,
            referenceType: 'REFUND',
            referenceId: transcriptId,
          });
        } catch (mErr: any) {
          console.warn('[AudioPipeline] Gagal mencatat mutasi refund:', mErr.message);
        }
        logService.info('AI_SERVICE', `Mengembalikan kuota ${durationSeconds}s ke user ${userId} karena pemrosesan transkrip gagal.`);
      } catch (refundErr: any) {
        logService.error('AI_SERVICE', `Gagal mengembalikan kuota ke user ${userId}: ${refundErr.message}`, refundErr);
      }
    }

    // Tandai status transcript sebagai 'failed' jika belum
    if (error.code !== 'NO_SPEECH_DETECTED' && transcriptId) {
      try {
        // Simpan pesan yang ramah pengguna, detail teknis mentah tersimpan di system_logs (UC-15)
        const userFriendlyFailure =
          'Pemrosesan audio gagal karena layanan AI sedang mengalami kendala sementara. Kuota Anda telah dikembalikan secara otomatis. Silakan coba unggah kembali beberapa saat lagi.';
        await transcriptModel.updateFailed(transcriptId, {
          summaryText: userFriendlyFailure,
        });
      } catch (dbErr: any) {
        logService.error('DATABASE', `Gagal update status transcript ke failed: ${dbErr.message}`, dbErr);
      }
    }

    throw error;
  }
}

export class AudioController {
  /**
   * POST /api/process-audio
   * Handler utama untuk unggah, validasi durasi & kuota, serta pemrosesan transkrip
   */
  async processAudio(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    let savedFilePath: string | null = null;
    let transcriptId: string | null = null;
    let durationSeconds = 0;
    let userId: string | null = null;
    let isQuotaReserved = false;

    try {
      // 1. Ambil file dari request multipart
      const part = await request.file();
      if (!part) {
        return reply.status(400).send({
          status: 'error',
          code: 'MISSING_FILE',
          message: 'File audio tidak ditemukan. Kirim file dengan multipart form-data (field: "audio").',
        });
      }

      if (part.fieldname !== 'audio') {
        return reply.status(400).send({
          status: 'error',
          code: 'INVALID_FIELD',
          message: `Field form-data tidak valid ('${part.fieldname}'). Gunakan field name 'audio'.`,
        });
      }

      // 2. Validasi ekstensi file
      const originalFileName = part.filename || 'audio.mp3';
      const ext = path.extname(originalFileName).toLowerCase();

      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return reply.status(400).send({
          status: 'error',
          code: 'INVALID_FORMAT',
          message: `Format file '${ext}' tidak didukung. Gunakan format .mp3, .wav, .m4a, atau .webm.`,
        });
      }

      // 3. Simpan file sementara ke disk
      await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
      const uniqueFileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}${ext}`;
      savedFilePath = path.join(UPLOAD_DIR, uniqueFileName);

      await pipeline(part.file, fs.createWriteStream(savedFilePath));
      const fileStats = await fs.promises.stat(savedFilePath);
      console.log(`[AudioController] File disimpan di: ${savedFilePath} (${fileStats.size} bytes)`);

      if (fileStats.size === 0) {
        await safeUnlink(savedFilePath);
        return reply.status(400).send({
          status: 'error',
          code: 'EMPTY_FILE',
          message: 'File audio yang diunggah kosong (0 bytes). Silakan periksa dan unggah kembali file audio yang valid.',
        });
      }

      // 4. Ambil user pengunggah dari token JWT
      userId = request.user?.id || null;
      if (!userId) {
        await safeUnlink(savedFilePath);
        return reply.status(401).send({
          status: 'error',
          code: 'UNAUTHORIZED',
          message: 'Akses tidak sah. Silakan login terlebih dahulu.',
        });
      }

      const user = await userModel.findById(userId);
      if (!user) {
        await safeUnlink(savedFilePath);
        return reply.status(404).send({
          status: 'error',
          code: 'USER_NOT_FOUND',
          message: 'Data pengguna tidak ditemukan di sistem.',
        });
      }

      // Cek saldo awal
      if (user.balance <= 0) {
        await safeUnlink(savedFilePath);
        return reply.status(402).send({
          status: 'error',
          code: 'INSUFFICIENT_QUOTA',
          message: 'Kuota pemrosesan Anda telah habis. Silakan hubungi admin untuk top up.',
        });
      }

      // 5. Ekstrak durasi audio secara lokal sebelum memanggil AI Whisper (Rule 2)
      durationSeconds = await aiService.getAudioDuration(savedFilePath);
      console.log(`[AudioController] Durasi audio terdeteksi: ${durationSeconds} detik (Saldo user: ${user.balance} detik)`);

      // Validasi durasi (CR-02, TC-UPL-008, TC-QTA-006)
      if (!durationSeconds || durationSeconds <= 0) {
        await safeUnlink(savedFilePath);
        return reply.status(400).send({
          status: 'error',
          code: 'INVALID_AUDIO_FILE',
          message: 'File audio tidak valid, rusak, atau durasinya tidak dapat ditentukan (0 detik). Pastikan file merupakan berkas audio yang benar.',
        });
      }

      // 5b. Reservasi kuota secara atomik di awal via UserModel (CR-03, TC-QTA-007)
      const remainingBalance = await userModel.reserveBalance(user.id, durationSeconds);
      if (remainingBalance === null) {
        await safeUnlink(savedFilePath);
        const currentBalance = await userModel.getBalance(user.id);
        return reply.status(402).send({
          status: 'error',
          code: 'INSUFFICIENT_QUOTA',
          message: `Durasi audio (${durationSeconds} detik) melebihi sisa saldo kuota Anda (${currentBalance} detik). Silakan hubungi admin atau top up kuota.`,
        });
      }

      isQuotaReserved = true;
      console.log(`[AudioController] Kuota berhasil direservasi di awal: -${durationSeconds}s (Sisa saldo: ${remainingBalance}s)`);

      // 6. Buat record awal di tabel transcripts via TranscriptModel
      const newTranscript = await transcriptModel.create({
        userId: user.id,
        originalFileName,
        filePath: `storage/uploads/${uniqueFileName}`,
        durationSeconds,
        status: 'processing',
      });

      transcriptId = newTranscript.id;
      console.log(`[AudioController] Record transcript dibuat: ${transcriptId} (status: processing, durasi: ${durationSeconds}s)`);

      // Catat mutasi DEBIT pengurangan kuota audio
      try {
        await quotaMutationModel.recordMutation({
          userId: user.id,
          type: 'DEBIT',
          amountSeconds: durationSeconds,
          balanceBefore: remainingBalance + durationSeconds,
          balanceAfter: remainingBalance,
          description: `Transkripsi Audio: ${originalFileName} (-${formatDurationDisplay(durationSeconds)})`,
          referenceType: 'TRANSCRIPTION',
          referenceId: transcriptId,
        });
      } catch (mutErr: any) {
        console.warn('[AudioController] Gagal mencatat mutasi transkripsi:', mutErr.message);
      }

      const isSync = (request.query as { sync?: string } | undefined)?.sync === 'true';

      if (isSync) {
        // Mode Sinkron (Kompatibilitas): Menunggu AI pipeline selesai dalam satu request HTTP
        const pipelineResult = await runTranscriptionPipeline({
          transcriptId,
          savedFilePath,
          durationSeconds,
          userId,
        });

        return reply.status(200).send({
          status: 'success',
          data: pipelineResult,
        });
      }

      // Mode Asinkron Default (CR-06, TC-TRS-011):
      // Kembalikan respons 202 Accepted dalam 1-2 detik ke client untuk mencegah 524 HTTP Timeout di Cloudflare Tunnel
      isQuotaReserved = false;

      reply.status(202).send({
        status: 'processing',
        message: 'Audio berhasil diunggah dan sedang diproses di antrean latar belakang.',
        data: {
          transcript_id: transcriptId,
          status: 'processing',
          duration_seconds: durationSeconds,
        },
      });

      // Jalankan pipeline AI di latar belakang secara asinkron
      runTranscriptionPipeline({
        transcriptId,
        savedFilePath,
        durationSeconds,
        userId,
      }).catch((bgErr: any) => {
        console.error(`[AudioController] Background pipeline gagal untuk ${transcriptId}:`, bgErr.message);
      });

    } catch (error: any) {
      console.error('[AudioController] Error saat memproses audio:', error);

      // Bersihkan file fisik jika masih ada
      await safeUnlink(savedFilePath);

      // Kembalikan reservasi kuota jika pemrosesan gagal di controller (CR-03 Refund)
      if (isQuotaReserved && userId && durationSeconds > 0) {
        try {
          const newBal = await userModel.refundBalance(userId, durationSeconds);
          try {
            await quotaMutationModel.recordMutation({
              userId,
              type: 'CREDIT',
              amountSeconds: durationSeconds,
              balanceBefore: newBal - durationSeconds,
              balanceAfter: newBal,
              description: `Pengembalian Kuota (Transkripsi Gagal) (+${formatDurationDisplay(durationSeconds)})`,
              referenceType: 'REFUND',
              referenceId: transcriptId || undefined,
            });
          } catch (mErr: any) {
            console.warn('[AudioController] Gagal mencatat mutasi refund:', mErr.message);
          }
          console.log(`[AudioController] Mengembalikan kuota ${durationSeconds}s ke user ${userId} karena pemrosesan gagal`);
        } catch (refundErr: any) {
          console.error('[AudioController] Gagal mengembalikan kuota:', refundErr.message);
        }
      }

      // Tandai status transcript sebagai 'failed' jika record sudah dibuat di DB
      if (transcriptId) {
        try {
          await transcriptModel.updateFailed(transcriptId, {
            summaryText: `Gagal memproses audio: ${error.message || 'Kesalahan sistem'}`,
          });
        } catch (dbErr: any) {
          console.error('[AudioController] Gagal update status transcript ke failed:', dbErr.message);
        }
      }

      // Tangani tipe error spesifik
      if (error.code === 'FST_INVALID_MULTIPART_CONTENT_TYPE') {
        return reply.status(400).send({
          status: 'error',
          code: 'INVALID_CONTENT_TYPE',
          message: 'Request harus berupa multipart/form-data dengan field file "audio".',
        });
      }

      if (error.code === 'FST_REQ_FILE_TOO_LARGE' || error.code === 'FST_FILES_LIMIT') {
        const maxMb = process.env.MAX_UPLOAD_SIZE_MB || '200';
        return reply.status(413).send({
          status: 'error',
          code: 'FILE_TOO_LARGE',
          message: `Ukuran file melebihi batas maksimal ${maxMb}MB.`,
        });
      }

      if (error.code === 'TEXT_TOO_LONG') {
        return reply.status(422).send({
          status: 'error',
          code: 'TEXT_TOO_LONG',
          message: error.message,
        });
      }

      if (error.code === 'AI_SERVICE_ERROR') {
        return reply.status(503).send({
          status: 'error',
          code: 'AI_SERVICE_ERROR',
          message: 'Layanan AI Hugging Face sedang mengalami kendala. Silakan coba sesaat lagi.',
          detail: error.message,
        });
      }

      return reply.status(500).send({
        status: 'error',
        code: error.code || 'INTERNAL_SERVER_ERROR',
        message: error.message || 'Terjadi kesalahan pada server saat memproses audio.',
      });
    }
  }

  /**
   * GET /api/transcripts/:id
   * Mengambil status dan hasil transkrip tertentu (CR-06, TC-TRS-011)
   */
  async getTranscriptStatus(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    try {
      const { id } = (request.params || {}) as { id?: string };
      const userId = request.user?.id;

      if (!id || typeof id !== 'string') {
        return reply.status(400).send({
          status: 'error',
          code: 'INVALID_ID',
          message: 'ID transkrip tidak valid.',
        });
      }

      if (!userId) {
        return reply.status(401).send({
          status: 'error',
          code: 'UNAUTHORIZED',
          message: 'Akses tidak sah.',
        });
      }

      const retentionDays = getTranscriptRetentionDays();
      let row = await transcriptModel.findByIdAndUserId(id, userId);

      if (
        row &&
        retentionDays > 0 &&
        (row.status === 'completed' || row.status === 'failed')
      ) {
        const deleted = await runTranscriptRetentionCleanup();
        if (deleted > 0) {
          row = await transcriptModel.findByIdAndUserId(id, userId);
        }
      }

      if (!row) {
        return reply.status(404).send({
          status: 'error',
          code: 'NOT_FOUND',
          message: 'Data transkrip tidak ditemukan.',
        });
      }

      const wordCount = row.raw_text
        ? row.raw_text.trim().split(/\s+/).filter(Boolean).length
        : 0;

      return reply.status(200).send({
        status: 'success',
        retentionDays,
        data: {
          ...row,
          word_count: wordCount,
        },
      });
    } catch (error: any) {
      console.error('[AudioController] Gagal mengambil status transkrip:', error);
      return reply.status(500).send({
        status: 'error',
        code: 'TRANSCRIPT_FETCH_ERROR',
        message: 'Gagal memuat status transkrip dari database.',
      });
    }
  }

  /**
   * GET /api/history
   * Mengambil riwayat transkripsi audio dari database (SRS UC-11 & Sequence Diagram SD-11)
   */
  async getHistory(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    try {
      const query = (request.query || {}) as {
        page?: string;
        limit?: string;
        status?: string | string[];
      };

      // 1. Sanitasi page & limit dengan aman (CR-07, TC-HIST-011)
      const rawPage = parseInt(query.page as string, 10);
      const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

      const rawLimit = parseInt(query.limit as string, 10);
      const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;

      const offset = (page - 1) * limit;

      // 2. Sanitasi filter status
      let filterStatus: string | null = null;
      if (typeof query.status === 'string') {
        filterStatus = query.status.toLowerCase().trim();
      } else if (Array.isArray(query.status) && typeof query.status[0] === 'string') {
        filterStatus = query.status[0].toLowerCase().trim();
      }

      const userId = request.user?.id;
      if (!userId) {
        return reply.status(401).send({
          status: 'error',
          code: 'UNAUTHORIZED',
          message: 'Akses tidak sah.',
        });
      }

      // Bersihkan transkrip yang telah melewati batas retensi sebelum membaca daftar riwayat
      await runTranscriptRetentionCleanup();

      // 3. Hitung total records pengguna via TranscriptModel
      const totalRecords = await transcriptModel.countHistory({ userId, status: filterStatus });

      // 4. Query data riwayat via TranscriptModel
      const historyData = await transcriptModel.findHistory({
        userId,
        status: filterStatus,
        limit,
        offset,
      });

      // 5. Kembalikan data dan total records (SD-11 langkah 6)
      return reply.status(200).send({
        status: 'success',
        retentionDays: getTranscriptRetentionDays(),
        data: historyData,
        totalRecords,
        page,
        limit,
        totalPages: Math.ceil(totalRecords / limit) || 1,
      });
    } catch (error: any) {
      console.error('[AudioController] Gagal mengambil riwayat transkripsi:', error);
      return reply.status(500).send({
        status: 'error',
        code: 'HISTORY_FETCH_ERROR',
        message: 'Gagal memuat riwayat transkripsi dari database. Coba refresh halaman.',
      });
    }
  }

  /**
   * DELETE /api/history/:id
   * Menghapus item riwayat transkripsi milik pengguna yang sedang login (SRS UC-12, Sequence SD-12, SDD Bab 7.3 TC-07)
   */
  async deleteHistoryItem(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    try {
      const { id } = (request.params || {}) as { id?: string };
      const userId = request.user?.id;

      if (!userId) {
        return reply.status(401).send({
          status: 'error',
          code: 'UNAUTHORIZED',
          message: 'Akses tidak sah. Silakan login terlebih dahulu.',
        });
      }

      if (!id || typeof id !== 'string') {
        return reply.status(400).send({
          status: 'error',
          code: 'INVALID_ID',
          message: 'ID transkrip tidak valid.',
        });
      }

      // 1. Eksekusi penghapusan berproteksi kepemilikan via TranscriptModel (mencegah IDOR)
      const deletedRecord = await transcriptModel.deleteByIdAndUserId(id, userId);

      if (!deletedRecord) {
        // Cek apakah transkrip ada di DB tetapi dimiliki pengguna lain (A3: SD-12 Langkah 7b)
        const existingRecord = await transcriptModel.findById(id);
        if (existingRecord && existingRecord.user_id !== userId) {
          return reply.status(403).send({
            status: 'error',
            code: 'FORBIDDEN',
            message: 'Anda tidak berwenang menghapus data riwayat ini.',
          });
        }

        // Jika memang tidak ditemukan sama sekali (A1: SD-12)
        return reply.status(404).send({
          status: 'error',
          code: 'NOT_FOUND',
          message: 'Data riwayat transkripsi tidak ditemukan atau sudah dihapus.',
        });
      }

      // 2. Jika berkas audio fisik masih tersimpan di storage server, hapus secara aman (SD-12 Langkah 13-14)
      if (deletedRecord.file_path) {
        await safeUnlink(deletedRecord.file_path);
      }

      logService.info('USER', `Pengguna ${userId} menghapus arsip transkripsi ${id} ('${deletedRecord.original_file_name}')`);

      return reply.status(200).send({
        status: 'success',
        message: 'Data riwayat transkripsi berhasil dihapus.',
        data: {
          id: deletedRecord.id,
        },
      });
    } catch (error: any) {
      console.error('[AudioController] Gagal menghapus riwayat transkripsi:', error);
      return reply.status(500).send({
        status: 'error',
        code: 'DELETE_HISTORY_ERROR',
        message: 'Gagal menghapus data riwayat transkripsi dari server. Silakan coba lagi.',
      });
    }
  }
}

export const audioController = new AudioController();
export default audioController;
