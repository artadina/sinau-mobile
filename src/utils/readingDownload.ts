export type DownloadedReadingMetadata = {
  uri: string;
  name: string;
};

export type ReadingPdfAvailability = {
  available: boolean;
  reason?: string;
};

export function parseReadingPdfAvailability(
  value: unknown
): ReadingPdfAvailability | null {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('available' in value) ||
    typeof value.available !== 'boolean'
  ) {
    return null;
  }
  return {
    available: value.available,
    ...('reason' in value && typeof value.reason === 'string'
      ? { reason: value.reason }
      : {}),
  };
}

export function parseDownloadedReading(
  value: string | null
): DownloadedReadingMetadata | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'uri' in parsed &&
      typeof parsed.uri === 'string' &&
      'name' in parsed &&
      typeof parsed.name === 'string'
    ) {
      return { uri: parsed.uri, name: parsed.name };
    }
    return null;
  } catch {
    return null;
  }
}

export function clampDownloadPercentage(bytesWritten: number, totalBytes: number) {
  if (!Number.isFinite(bytesWritten) || !Number.isFinite(totalBytes) || totalBytes <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.floor((bytesWritten / totalBytes) * 100)));
}

export function readingDownloadErrorMessage(error: unknown) {
  const status =
    typeof error === 'object' && error !== null && 'status' in error
      ? error.status
      : undefined;
  if (status === 401) {
    return 'Sesi login Anda sudah berakhir. Silakan masuk kembali.';
  }
  if (status === 403) {
    return 'Bacaan ini belum bisa diunduh. Pastikan unit tersedia untuk akunmu.';
  }
  if (status === 404) {
    return 'Bacaan PDF belum tersedia untuk unit ini.';
  }
  if (status === 0) {
    return 'Tidak bisa terhubung. Periksa koneksi internet lalu coba lagi.';
  }
  if (status === 429) {
    return 'Permintaan terlalu sering. Tunggu sebentar lalu coba lagi.';
  }

  const message = error instanceof Error ? error.message : '';
  if (/cancel|canceled|cancelled/i.test(message)) {
    return 'Pemilihan folder dibatalkan. Pilih folder untuk menyimpan PDF.';
  }
  if (
    /ENOSPC|NO_SPACE|disk full|no space|not enough space|quota|insufficient storage/i.test(
      message
    )
  ) {
    return 'Penyimpanan perangkat penuh. Kosongkan ruang lalu coba lagi.';
  }
  if (/permission|access denied|failed to create/i.test(message)) {
    return 'Folder tidak dapat digunakan. Pilih folder lain lalu coba lagi.';
  }
  if (
    typeof status === 'number' &&
    status >= 400 &&
    message.trim().length > 0
  ) {
    return message;
  }
  if (
    message.startsWith('PDF ') ||
    message.startsWith('Server ') ||
    message.startsWith('Fitur berbagi') ||
    message.startsWith('Berkas ') ||
    message.startsWith('Belum ada aplikasi') ||
    message.startsWith('Unduh PDF')
  ) {
    return message;
  }
  return 'PDF bacaan belum bisa disimpan atau dibagikan. Silakan coba lagi.';
}
