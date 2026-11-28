import { getToken } from '../storage/token';

// Alamat server Laravel. Diambil dari .env.local (lihat Langkah 5).
export const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000';

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string[]>;
  code?: string;

  constructor(
    message: string,
    status: number,
    fieldErrors?: Record<string, string[]>,
    code?: string
  ) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.code = code;
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean; // true = sertakan token login
};

type UnauthorizedHandler = () => void | Promise<void>;

let unauthorizedHandler: UnauthorizedHandler | undefined;

export function setUnauthorizedHandler(
  handler: UnauthorizedHandler
): () => void {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = undefined;
  };
}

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
    // FR-L03: login memakai pesan umum dari server; 401 lain mengakhiri sesi.
    if (path !== '/api/login') await unauthorizedHandler?.();
    throw new ApiError(
      data?.message ?? 'Sesi login Anda sudah berakhir. Silakan masuk kembali.',
      401,
      undefined,
      data?.code
    );
  }
  if (res.status === 422) {
    throw new ApiError(
      data?.message ?? 'Data yang dikirim belum lengkap atau belum valid.',
      422,
      data?.errors,
      data?.code
    );
  }
  throw new ApiError(
    data?.message ?? 'Terjadi kendala. Silakan coba lagi sebentar.',
    res.status,
    undefined,
    data?.code
  );
}