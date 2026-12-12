import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  DEFAULT_TRANSCRIPT_RETENTION_DAYS,
  getTranscriptRetentionDays,
  runTranscriptRetentionCleanup,
} from '../src/services/retentionService';
import { transcriptModel } from '../src/models/transcriptModel';
import { logService } from '../src/services/logService';

vi.mock('../src/models/transcriptModel', () => {
  const mock = {
    deleteOlderThanDays: vi.fn(),
  };
  return { default: mock, transcriptModel: mock };
});

vi.mock('../src/services/logService', () => {
  const mock = {
    info: vi.fn(),
  };
  return { default: mock, logService: mock };
});

describe('retentionService', () => {
  const originalEnv = process.env.TRANSCRIPT_RETENTION_DAYS;

  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.TRANSCRIPT_RETENTION_DAYS;
  });

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.TRANSCRIPT_RETENTION_DAYS;
    } else {
      process.env.TRANSCRIPT_RETENTION_DAYS = originalEnv;
    }
  });

  it('mengembalikan default 7 hari saat TRANSCRIPT_RETENTION_DAYS tidak disetel atau tidak valid', () => {
    expect(getTranscriptRetentionDays()).toBe(DEFAULT_TRANSCRIPT_RETENTION_DAYS);

    process.env.TRANSCRIPT_RETENTION_DAYS = 'abc';
    expect(getTranscriptRetentionDays()).toBe(7);
  });

  it('membaca nilai retensi kustom dari env TRANSCRIPT_RETENTION_DAYS', () => {
    process.env.TRANSCRIPT_RETENTION_DAYS = '14';
    expect(getTranscriptRetentionDays()).toBe(14);
  });

  it('menonaktifkan cleanup jika TRANSCRIPT_RETENTION_DAYS <= 0', async () => {
    process.env.TRANSCRIPT_RETENTION_DAYS = '0';
    const deleted = await runTranscriptRetentionCleanup();

    expect(deleted).toBe(0);
    expect(transcriptModel.deleteOlderThanDays).not.toHaveBeenCalled();
  });

  it('menghapus transkrip lama dan mencatat ke system_logs saat ada baris terhapus', async () => {
    vi.mocked(transcriptModel.deleteOlderThanDays).mockResolvedValueOnce(3);
    const mockLogger = { info: vi.fn(), warn: vi.fn() };

    const deleted = await runTranscriptRetentionCleanup(mockLogger);

    expect(deleted).toBe(3);
    expect(transcriptModel.deleteOlderThanDays).toHaveBeenCalledWith(7);
    expect(mockLogger.info).toHaveBeenCalledOnce();
    expect(logService.info).toHaveBeenCalledWith(
      'SYSTEM',
      expect.stringContaining('3 transkrip (> 7 hari)')
    );
  });

  it('menangani error database dengan aman tanpa melempar exception', async () => {
    vi.mocked(transcriptModel.deleteOlderThanDays).mockRejectedValueOnce(new Error('DB error'));
    const mockLogger = { info: vi.fn(), warn: vi.fn() };

    const deleted = await runTranscriptRetentionCleanup(mockLogger);

    expect(deleted).toBe(0);
    expect(mockLogger.warn).toHaveBeenCalledOnce();
  });
});
