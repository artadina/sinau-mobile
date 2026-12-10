import { api, apiFile } from './client';
import type { CertificateRecord } from '../utils/certificates';

type ApiResponse<T> = {
  data: T;
};

export async function getCertificates() {
  const response = await api<ApiResponse<CertificateRecord[]>>(
    '/api/certificates'
  );
  return response.data;
}

export async function getCertificate(certificateId: string) {
  const response = await api<ApiResponse<CertificateRecord | null>>(
    `/api/certificates/${encodeURIComponent(certificateId)}`
  );
  return response.data;
}

export function getCertificatePdf(certificateId: string) {
  return apiFile(
    `/api/certificates/${encodeURIComponent(certificateId)}/pdf`
  );
}
