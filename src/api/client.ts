import { getToken, clearToken } from '../storage/token';

// Alamat server Laravel. Diambil dari .env.local (lihat Langkah 5).
export const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000';

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean; // true = sertakan token login
};

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;

  const headers: Record<string, string> = {
    Accept: 'application/json', // wajib agar Laravel membalas JSON, bukan halaman HTML
    'Content-Type': 'application/json',
  };

  if (auth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(
      'Tidak bisa terhubung. Periksa koneksi internetmu lalu coba lagi.',
      0
    );
  } finally {
    clearTimeout(timer);
  }

  const data = await res.json().catch(() => null);

  if (res.ok) return data as T;

  if (res.status === 401) {
    await clearToken(); // token tidak valid atau sudah kedaluwarsa
    throw new ApiError('Sesimu berakhir. Silakan masuk lagi.', 401);
  }
  if (res.status === 422) {
    throw new ApiError(
      data?.message ?? 'Ada isian yang perlu diperbaiki.',
      422,
      data?.errors
    );
  }
  throw new ApiError(
    data?.message ?? 'Terjadi kendala. Coba lagi sebentar.',
    res.status
  );
}