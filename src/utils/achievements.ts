import type { CertificateRecord } from './certificates';

export type MilestoneProgressView = {
  completed: number;
  target: number;
  remaining: number;
  percentage: number;
};

export function getCertificateKey(
  certificate: Pick<CertificateRecord, 'id' | 'certificate_number'>
): string | null {
  if (certificate.id !== undefined && certificate.id !== null) {
    return String(certificate.id);
  }
  const number = certificate.certificate_number?.trim();
  if (number) {
    return `num:${number}`;
  }
  return null;
}

export function isMilestoneCertificate(
  certificate: Pick<CertificateRecord, 'type'>
): boolean {
  const type = certificate.type?.trim().toLowerCase() ?? '';
  return type === 'milestone' || type.includes('milestone');
}

export function sortCertificatesNewestFirst(
  certificates: readonly CertificateRecord[]
): CertificateRecord[] {
  return certificates
    .map((certificate, index) => {
      const parsed = certificate.issued_at
        ? Date.parse(certificate.issued_at)
        : Number.NaN;
      return {
        certificate,
        index,
        timestamp: Number.isFinite(parsed) ? parsed : null,
      };
    })
    .sort((left, right) => {
      if (left.timestamp !== null && right.timestamp !== null) {
        if (right.timestamp !== left.timestamp) {
          return right.timestamp - left.timestamp;
        }
        return left.index - right.index;
      }
      if (left.timestamp !== null) return -1;
      if (right.timestamp !== null) return 1;
      return left.index - right.index;
    })
    .map((entry) => entry.certificate);
}

export function formatCertificateShortDate(value?: string): string {
  if (!value) return 'Tanggal terbit belum tersedia';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function parseMilestoneProgress(input?: {
  completedModules?: number | null;
  targetModules?: number | null;
  hasMilestoneCertificate?: boolean;
}): MilestoneProgressView | null {
  if (!input || input.hasMilestoneCertificate) {
    return null;
  }
  const completed = input.completedModules;
  const target = input.targetModules;
  if (
    typeof completed !== 'number' ||
    typeof target !== 'number' ||
    !Number.isFinite(completed) ||
    !Number.isFinite(target) ||
    target <= 0 ||
    completed < 0 ||
    completed >= target
  ) {
    return null;
  }
  const percentage = Math.min(100, Math.round((completed / target) * 100));
  return {
    completed,
    target,
    remaining: target - completed,
    percentage,
  };
}

export function chunkItems<T>(items: readonly T[], size = 2): T[][] {
  if (size <= 0) return [];
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}
