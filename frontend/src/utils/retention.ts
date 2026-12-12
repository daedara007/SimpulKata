export const DEFAULT_RETENTION_DAYS = 7;

export interface RetentionCountdown {
  label: string;
  compactLabel: string;
  isUrgent: boolean;
  isExpired: boolean;
}

/**
 * Menghitung sisa waktu sebelum transkrip dihapus otomatis berdasarkan
 * tanggal pembuatan dan batas hari retensi dari backend.
 */
export function getRetentionCountdown(
  createdAt: string | Date | undefined,
  retentionDays = DEFAULT_RETENTION_DAYS,
  nowMs = Date.now()
): RetentionCountdown | null {
  if (!createdAt || retentionDays <= 0) {
    return null;
  }

  const createdMs = new Date(createdAt).getTime();
  if (!Number.isFinite(createdMs)) {
    return null;
  }

  const expiresAtMs = createdMs + retentionDays * 24 * 60 * 60 * 1000;
  const diffMs = expiresAtMs - nowMs;

  if (diffMs <= 0) {
    return {
      label: 'Segera dihapus otomatis oleh sistem',
      compactLabel: 'Segera dihapus',
      isUrgent: true,
      isExpired: true,
    };
  }

  const totalMinutes = Math.floor(diffMs / (60 * 1000));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;

  if (days >= 1) {
    return {
      label: `${days} hari ${hours} jam`,
      compactLabel: `${days}h ${hours}j`,
      isUrgent: days < 1,
      isExpired: false,
    };
  }

  if (hours >= 1) {
    return {
      label: `${hours} jam ${minutes} menit`,
      compactLabel: `${hours}j ${minutes}m`,
      isUrgent: true,
      isExpired: false,
    };
  }

  const safeMinutes = Math.max(1, minutes);
  return {
    label: `${safeMinutes} menit`,
    compactLabel: `${safeMinutes}m`,
    isUrgent: true,
    isExpired: false,
  };
}
