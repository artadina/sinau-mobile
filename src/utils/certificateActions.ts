import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getCertificatePdf } from '../api/certificates';

export function certificateFileName(certificateId: string): string {
  const safeId = certificateId.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `sertifikat-${safeId}.pdf`;
}

export async function downloadCertificatePdfToPickedDirectory(
  certificateId: string
): Promise<string> {
  const directory = await Directory.pickDirectoryAsync();
  const bytes = await getCertificatePdf(certificateId);
  const name = certificateFileName(certificateId);
  const existing = directory
    .list()
    .find((item) => item instanceof File && item.name === name);
  const file =
    existing instanceof File
      ? existing
      : directory.createFile(name, 'application/pdf');
  file.create({ overwrite: true });
  await file.write(bytes);
  if (!file.exists || file.size === 0) {
    throw new Error('PDF belum berhasil disimpan ke perangkat.');
  }
  return file.uri;
}

export async function shareCertificatePdfFile(
  certificateId: string
): Promise<void> {
  const file = new File(Paths.cache, certificateFileName(certificateId));
  const bytes = await getCertificatePdf(certificateId);
  file.create({ intermediates: true, overwrite: true });
  await file.write(bytes);
  if (!file.exists || file.size === 0) {
    throw new Error('PDF belum berhasil disiapkan untuk dibagikan.');
  }
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Fitur berbagi berkas tidak tersedia di perangkat ini.');
  }
  await Sharing.shareAsync(file.uri, {
    dialogTitle: 'Bagikan sertifikat',
    mimeType: 'application/pdf',
  });
}
