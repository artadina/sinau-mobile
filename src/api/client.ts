import { File, type Directory, type DownloadProgress } from 'expo-file-system';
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
    console.log('BASE URL:', BASE_URL);
console.log('REQUEST URL:', `${BASE_URL}${path}`);
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    console.log('Fetch error:', error);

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

export async function apiFile(path: string): Promise<Uint8Array> {
  const token = await getToken();
  const headers: Record<string, string> = {
    Accept: 'application/pdf, application/json',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: 'GET',
      headers,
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

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    if (res.status === 401) {
      await unauthorizedHandler?.();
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
      data?.message ?? 'PDF sertifikat belum bisa diunduh. Silakan coba lagi.',
      res.status,
      undefined,
      data?.code
    );
  }

  if (
    !res.headers.get('content-type')?.toLowerCase().includes('application/pdf')
  ) {
    throw new ApiError(
      'Server tidak mengirim berkas PDF sertifikat.',
      res.status
    );
  }

  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length === 0) {
    throw new ApiError('Berkas PDF sertifikat kosong.', res.status);
  }
  return bytes;
}

function parsePdfFilename(
  contentDisposition: string | null,
  fallbackName: string
) {
  if (!contentDisposition) return fallbackName;
  let rawName: string | undefined;
  const utf8Match = contentDisposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      rawName = decodeURIComponent(utf8Match[1].trim());
    } catch {
      rawName = utf8Match[1].trim();
    }
  } else {
    rawName = contentDisposition
      .match(/filename\s*=\s*"?([^";]+)"?/i)?.[1]
      ?.trim();
  }
  if (!rawName) return fallbackName;
  const clean = rawName.replace(/[\\/]+/g, '_').replace(/^"+|"+$/g, '');
  if (!clean) return fallbackName;
  return clean.toLowerCase().endsWith('.pdf') ? clean : `${clean}.pdf`;
}

export async function apiDownloadFile(
  path: string,
  destination: Directory,
  onProgress: (progress: DownloadProgress) => void
) {
  const token = await getToken();
  const headers: Record<string, string> = {
    Accept: 'application/pdf, application/json',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);

  let res: Response;
  try {
    onProgress({ bytesWritten: 0, totalBytes: 1 });
    res = await fetch(`${BASE_URL}${path}`, {
      method: 'GET',
      headers,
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

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    if (res.status === 401) {
      await unauthorizedHandler?.();
      throw new ApiError(
        data?.message ?? 'Sesi login Anda sudah berakhir. Silakan masuk kembali.',
        401,
        undefined,
        data?.code
      );
    }
    if (res.status === 403) {
      throw new ApiError(
        data?.message ??
          'Bacaan ini belum bisa diunduh. Pastikan unit tersedia untuk akunmu.',
        403,
        undefined,
        data?.code
      );
    }
    if (res.status === 404) {
      throw new ApiError(
        data?.message ?? 'Bacaan tidak tersedia untuk unit ini.',
        404,
        undefined,
        data?.code
      );
    }
    if (res.status === 429) {
      throw new ApiError(
        data?.message ?? 'Permintaan terlalu sering. Tunggu sebentar lalu coba lagi.',
        429,
        undefined,
        data?.code
      );
    }
    throw new ApiError(
      data?.message ?? 'PDF bacaan belum bisa diunduh. Silakan coba lagi.',
      res.status,
      undefined,
      data?.code
    );
  }

  const contentType = res.headers.get('content-type')?.toLowerCase() ?? '';
  if (contentType && !contentType.includes('application/pdf')) {
    throw new ApiError('Server tidak mengirim berkas PDF bacaan.', res.status);
  }

  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length === 0) {
    throw new ApiError('Berkas PDF bacaan kosong.', res.status);
  }
  onProgress({ bytesWritten: bytes.length, totalBytes: bytes.length });

  const fileName = parsePdfFilename(
    res.headers.get('content-disposition'),
    `sinau-bacaan-${Date.now()}.pdf`
  );

  let existing: File | undefined;
  try {
    const found = destination
      .list()
      .find((item) => item instanceof File && item.name === fileName);
    if (found instanceof File) existing = found;
  } catch {
    existing = undefined;
  }

  const file = existing ?? destination.createFile(fileName, 'application/pdf');
  file.create({ overwrite: true });
  await file.write(bytes);
  return file;
}
