/**
 * server.ts - Entry Point Fastify Server SimpulKata
 *
 * Struktur:
 * - Load environment variables (.env)
 * - Inisiasi Fastify dengan logger pino-pretty
 * - Register plugins: multipart (upload audio), cors, jwt
 * - Daftarkan routes dasar & health check
 * - Test koneksi database PostgreSQL
 * - Jalankan server di 0.0.0.0:PORT (siap untuk Docker & self-hosted)
 *
 * Referensi: SDD Bab 6 - Desain Arsitektur, SRS 2.5 - Batasan Implementasi
 */

import dotenv from 'dotenv';
dotenv.config();

import Fastify, { FastifyRequest, FastifyReply } from 'fastify';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import jwt from '@fastify/jwt';

import db from './db';
import { transcriptModel, sessionModel, otpModel, orderModel, userModel } from './models';
import { cleanupExpiredChunks } from './controllers/uploadController';
import authRoutes from './routes/auth';
import audioRoutes from './routes/audio';
import userRoutes from './routes/user';
import adminRoutes from './routes/admin';
import orderRoutes from './routes/payment';
import { paymentController } from './controllers/paymentController';
import { logService } from './services/logService';
import {
  getTranscriptRetentionDays,
  runTranscriptRetentionCleanup,
  startRetentionScheduler,
} from './services/retentionService';

const fastify = Fastify({
  logger: {
    transport: {
      target: 'pino-pretty',
      options: {
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname',
        colorize: true,
      },
    },
  },
});

// ----------------------------------------------------------
// PLUGIN: @fastify/cors
// Mengizinkan request dari frontend Vue.js
// ----------------------------------------------------------
const allowedProductionOrigins = (
  process.env.FRONTEND_URL || 'https://simpulkata.fragpoint.my.id,http://localhost:8080'
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

fastify.register(cors, {
  origin: (origin, cb) => {
    if (!origin || process.env.NODE_ENV !== 'production') {
      return cb(null, true);
    }
    if (allowedProductionOrigins.includes(origin)) {
      return cb(null, true);
    }
    return cb(new Error('Origin tidak diizinkan oleh CORS'), false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
});

// ----------------------------------------------------------
// PLUGIN: @fastify/multipart
// Limit: 200MB (Mendukung rekaman perkuliahan/rapat panjang)
// ----------------------------------------------------------
const MAX_FILE_SIZE_MB = parseInt(process.env.MAX_UPLOAD_SIZE_MB || '200', 10);
fastify.register(multipart, {
  limits: {
    fileSize: MAX_FILE_SIZE_MB * 1024 * 1024,
    files: 1,
  },
});

// ----------------------------------------------------------
// PLUGIN: @fastify/jwt
// Autentikasi berbasis token JWT (SRS UC-01 & UC-02)
// ----------------------------------------------------------
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.trim() === '' || jwtSecret === 'simpulkata-jwt-default-secret-key-change-me') {
  fastify.log.fatal('[Security] JWT_SECRET wajib dikonfigurasi dan tidak boleh kosong atau menggunakan default insecure key.');
  throw new Error('JWT_SECRET wajib dikonfigurasi dan tidak boleh kosong atau menggunakan default insecure key.');
}

fastify.register(jwt, {
  secret: jwtSecret,
});

// Decorator untuk memproteksi routes yang mewajibkan login
fastify.decorate('authenticate', async function (request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    return reply.status(401).send({
      status: 'error',
      code: 'UNAUTHORIZED',
      message: 'Akses ditolak. Token autentikasi tidak valid atau telah kedaluwarsa. Silakan login kembali.',
    });
  }

  const accountStatus = await userModel.getStatusById(request.user.id);
  if (!accountStatus || accountStatus === 'SUSPENDED') {
    return reply.status(401).send({
      status: 'error',
      code: 'ACCOUNT_SUSPENDED',
      message: 'Akun Anda sedang ditangguhkan oleh Administrator. Silakan hubungi tim dukungan.',
    });
  }
});

// ----------------------------------------------------------
// ROUTES DASAR
// ----------------------------------------------------------
const healthHandler = async () => {
  return {
    status: 'ok',
    service: 'SimpulKata Backend',
    version: '1.1.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    retentionDays: getTranscriptRetentionDays(),
  };
};

fastify.get('/health', healthHandler);
fastify.get('/api/health', healthHandler);

/**
 * GET /health/db
 * Health check khusus untuk koneksi database
 */
fastify.get('/health/db', async (_request: FastifyRequest, reply: FastifyReply) => {
  try {
    const result = await db.query('SELECT NOW() AS db_time, version() AS db_version');
    return {
      status: 'ok',
      database: 'connected',
      db_time: result.rows[0].db_time,
      db_version: result.rows[0].db_version,
    };
  } catch (err) {
    fastify.log.error({ err }, '[Health/DB] Koneksi database gagal');
    return reply.status(503).send({
      status: 'error',
      database: 'disconnected',
      message: 'Database tidak dapat dijangkau. Pastikan PostgreSQL berjalan.',
    });
  }
});

// ----------------------------------------------------------
// ROUTES APLIKASI
// ----------------------------------------------------------
fastify.register(authRoutes, { prefix: '/api/auth' });
fastify.register(audioRoutes, { prefix: '/api' });
fastify.register(userRoutes, { prefix: '/api/users' });
fastify.register(adminRoutes, { prefix: '/api/admin' });
fastify.register(orderRoutes, { prefix: '/api/orders' });

// Webhook resmi Midtrans Payment Gateway (SRS UC-14, Sequence SD-14, SDD TC-04)
fastify.post('/api/webhook/payment', (request, reply) => paymentController.handleWebhook(request, reply));

// ----------------------------------------------------------
// GLOBAL ERROR HANDLER (Sentralisasi Error ke System Logs & Sanitasi Response)
// ----------------------------------------------------------
fastify.setErrorHandler((error: any, request: FastifyRequest, reply: FastifyReply) => {
  fastify.log.error(error);

  const statusCode = error.statusCode || 500;
  const endpoint = `${request.method} ${request.url}`;

  // Rekam error secara terstruktur ke tabel system_logs (UC-15)
  if (statusCode >= 500) {
    logService.error('SYSTEM', `Internal Server Error pada [${endpoint}]: ${error.message}`, error);
  } else if (statusCode >= 400) {
    logService.warn('SYSTEM', `Client Error (${statusCode}) pada [${endpoint}]: ${error.message}`);
  }

  if (error.validation) {
    return reply.status(400).send({
      status: 'error',
      code: 'VALIDATION_ERROR',
      message: 'Data masukan yang dikirim tidak valid.',
      details: error.validation,
    });
  }

  if (error.code === 'FST_FILES_LIMIT' || error.code === 'FST_REQ_FILE_TOO_LARGE') {
    return reply.status(413).send({
      status: 'error',
      code: 'FILE_TOO_LARGE',
      message: `Ukuran berkas melebihi batas maksimal ${MAX_FILE_SIZE_MB}MB.`,
    });
  }

  if (error.code === 'FST_INVALID_MULTIPART_CONTENT_TYPE') {
    return reply.status(400).send({
      status: 'error',
      code: 'INVALID_CONTENT_TYPE',
      message: 'Permintaan harus berupa multipart/form-data dengan berkas audio.',
    });
  }

  // Sanitasi pesan internal untuk status 500 demi keamanan dan kejelasan pengguna
  const clientSafeMessage =
    statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'Terjadi kendala pada server saat memproses permintaan Anda. Silakan coba kembali beberapa saat lagi.'
      : error.message || 'Terjadi kesalahan pada server.';

  return reply.status(statusCode).send({
    status: 'error',
    code: error.code || 'INTERNAL_SERVER_ERROR',
    message: clientSafeMessage,
  });
});

// ----------------------------------------------------------
// NOT FOUND HANDLER
// ----------------------------------------------------------
fastify.setNotFoundHandler((request: FastifyRequest, reply: FastifyReply) => {
  return reply.status(404).send({
    status: 'error',
    code: 'NOT_FOUND',
    message: `Route ${request.method} ${request.url} tidak ditemukan.`,
  });
});

// ----------------------------------------------------------
// START SERVER
// ----------------------------------------------------------
const start = async () => {
  try {
    const PORT = parseInt(process.env.PORT || '3000', 10);
    const HOST = '0.0.0.0';

    // Test koneksi database sebelum server menerima request
    fastify.log.info('[Startup] Menguji koneksi ke database...');
    await db.testConnection();

    // Pastikan kolom target_email tersedia pada otp_requests untuk mengikat OTP ganti email
    try {
      await db.query(`ALTER TABLE otp_requests ADD COLUMN IF NOT EXISTS target_email VARCHAR(255) DEFAULT NULL`);
    } catch (schemaErr: any) {
      fastify.log.warn({ err: schemaErr }, '[Startup] Gagal memverifikasi kolom target_email pada otp_requests');
    }

    // Pembersihan transkrip berstatus 'processing' yang menggantung akibat restart/crash (CR-19, TC-TRS-010)
    try {
      const affectedRows = await transcriptModel.cleanupHangingProcessing();
      if (affectedRows > 0) {
        fastify.log.info(`[Startup] Membersihkan ${affectedRows} record transkrip menggantung ('processing' -> 'failed').`);
      }
    } catch (cleanupErr: any) {
      fastify.log.warn({ err: cleanupErr }, '[Startup] Gagal membersihkan record transkrip menggantung');
    }

    // Pembersihan sesi login yang sudah kedaluwarsa di tabel user_sessions (referensi/erd.puml)
    try {
      const deletedSessions = await sessionModel.deleteExpired();
      if (deletedSessions > 0) {
        fastify.log.info(`[Startup] Membersihkan ${deletedSessions} sesi login yang kedaluwarsa.`);
      }
    } catch (sessionErr: any) {
      fastify.log.warn({ err: sessionErr }, '[Startup] Gagal membersihkan sesi login kedaluwarsa');
    }

    // Pembersihan kode OTP yang sudah kedaluwarsa di tabel otp_requests (referensi/erd.puml)
    try {
      const deletedOtps = await otpModel.deleteExpired();
      if (deletedOtps > 0) {
        fastify.log.info(`[Startup] Membersihkan ${deletedOtps} rekaman OTP yang kedaluwarsa.`);
      }
    } catch (otpErr: any) {
      fastify.log.warn({ err: otpErr }, '[Startup] Gagal membersihkan record OTP kedaluwarsa');
    }

    // Pembersihan folder chunk unggahan yang kedaluwarsa / menggantung
    try {
      const deletedChunks = await cleanupExpiredChunks();
      if (deletedChunks > 0) {
        fastify.log.info(`[Startup] Membersihkan ${deletedChunks} folder upload chunk yang kedaluwarsa.`);
      }
    } catch (chunkErr: any) {
      fastify.log.warn({ err: chunkErr }, '[Startup] Gagal membersihkan folder chunk kedaluwarsa');
    }

    // Pembersihan pesanan pending > 24 jam agar tidak menggantung selamanya
    try {
      const expiredOrders = await orderModel.expireStalePendingOrders(24);
      if (expiredOrders > 0) {
        fastify.log.info(`[Startup] Menandai ${expiredOrders} pesanan pending yang kedaluwarsa (> 24 jam) sebagai 'cancelled'.`);
      }
    } catch (orderErr: any) {
      fastify.log.warn({ err: orderErr }, '[Startup] Gagal membersihkan pesanan pending kedaluwarsa');
    }

    // Pembersihan otomatis transkrip lama demi privasi pengguna (TRANSCRIPT_RETENTION_DAYS)
    await runTranscriptRetentionCleanup(fastify.log);
    startRetentionScheduler(fastify.log);

    // Jalankan server
    await fastify.listen({ port: PORT, host: HOST });
    fastify.log.info(`[Startup] SimpulKata Backend berjalan di http://${HOST}:${PORT}`);
    fastify.log.info(`[Startup] Health check: http://localhost:${PORT}/health`);
    fastify.log.info(`[Startup] DB health  : http://localhost:${PORT}/health/db`);

  } catch (err) {
    fastify.log.error({ err }, '[Startup] Gagal menjalankan server');
    process.exit(1);
  }
};

start();

