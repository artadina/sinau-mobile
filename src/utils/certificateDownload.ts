export function certificateDownloadErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = error.status;
    if (status === 401) {
      return 'Sesi login Anda sudah berakhir. Silakan masuk kembali.';
    }
    if (status === 0) {
      return 'Tidak bisa terhubung. Periksa koneksi internet lalu coba lagi.';
    }
    if (typeof status === 'number' && 'message' in error) {
      const message = error.message;
      if (typeof message === 'string' && message) return message;
    }
  }

  const message = error instanceof Error ? error.message : '';
  if (/cancel|canceled|cancelled/i.test(message)) {
    return 'Pemilihan folder dibatalkan. Pilih folder untuk menyimpan PDF.';
  }
  if (/ENOSPC|NO_SPACE|disk full|no space|quota|insufficient storage/i.test(message)) {
    return 'Penyimpanan perangkat penuh. Kosongkan ruang lalu coba lagi.';
  }
  if (
    message.startsWith('PDF ') ||
    message.startsWith('Fitur berbagi') ||
    message.startsWith('Belum ada aplikasi') ||
    message.startsWith('Sertifikat ') ||
    message.startsWith('Unduh PDF')
  ) {
    return message;
  }
  return 'PDF belum bisa disimpan atau dibagikan. Silakan coba lagi.';
}
