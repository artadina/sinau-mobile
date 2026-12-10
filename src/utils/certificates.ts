export type CertificateRecord = {
  id?: number | string;
  title?: string;
  module_title?: string;
  certificate_number?: string;
  issued_at?: string;
  type?: string;
};

export type CertificatePair = {
  module?: CertificateRecord | null;
  milestone?: CertificateRecord | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseCertificate(value: unknown): CertificateRecord | null | undefined {
  if (value === undefined || value === null) return value;
  if (!isRecord(value)) {
    throw new Error('Data sertifikat belum sesuai. Silakan coba lagi.');
  }
  return value;
}

export function parseCertificatePair(
  value: unknown
): CertificatePair | null | undefined {
  if (value === undefined || value === null) return value;
  if (!isRecord(value)) {
    throw new Error('Data sertifikat belum sesuai. Silakan coba lagi.');
  }

  return {
    module: parseCertificate(value.module),
    milestone: parseCertificate(value.milestone),
  };
}
