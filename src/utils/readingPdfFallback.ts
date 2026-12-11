import { Directory, File } from 'expo-file-system';
import * as Print from 'expo-print';
import { ApiError, BASE_URL } from '../api/client';
import { normalizeReadingHtml } from '../components/UnitReadingContent';
import { getToken } from '../storage/token';
import { colors } from '../theme/colors';

const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const MAX_INLINE_IMAGE_BYTES = 5 * 1024 * 1024;
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

export function shouldFallbackToLocalReadingPdf(
  error: unknown,
  readingHtml?: string | null
): boolean {
  if (!readingHtml || !readingHtml.trim()) {
    return false;
  }

  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403 || error.status === 0) {
      return false;
    }

    return (
      error.status === 413 ||
      error.status === 422 ||
      error.status >= 500 ||
      /terlalu besar/i.test(error.message)
    );
  }

  if (error instanceof Error) {
    return /terlalu besar/i.test(error.message);
  }

  return false;
}

export function isSizeLimitPdfReason(reason?: string | null): boolean {
  return Boolean(reason && /terlalu besar/i.test(reason));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHtmlForPrint(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, '')
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object\b[^>]*>[\s\S]*?<\/object>/gi, '')
    .replace(/<embed\b[^>]*\/?>/gi, '')
    .replace(/<form\b[^>]*>[\s\S]*?<\/form>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(
      /(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi,
      '$1=$2#$2'
    );
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const hasB1 = i + 1 < bytes.length;
    const hasB2 = i + 2 < bytes.length;
    const b1 = hasB1 ? bytes[i + 1] : 0;
    const b2 = hasB2 ? bytes[i + 2] : 0;

    const triplet = (b0 << 16) | (b1 << 8) | b2;
    chunks.push(
      BASE64_ALPHABET[(triplet >> 18) & 0x3f] +
        BASE64_ALPHABET[(triplet >> 12) & 0x3f] +
        (hasB1 ? BASE64_ALPHABET[(triplet >> 6) & 0x3f] : '=') +
        (hasB2 ? BASE64_ALPHABET[triplet & 0x3f] : '=')
    );
  }
  return chunks.join('');
}

function resolvePrivateOrLocalImageUrl(rawSrc: string): string | null {
  const src = rawSrc.trim();
  if (!src || src.startsWith('data:')) {
    return null;
  }

  if (src.startsWith('/')) {
    return `${BASE_URL}${src}`;
  }

  try {
    const parsed = new URL(src);
    const base = new URL(BASE_URL);
    if (LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase())) {
      return `${BASE_URL}${parsed.pathname}${parsed.search}`;
    }
    if (parsed.origin === base.origin) {
      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
}

async function fetchImageAsDataUri(
  url: string,
  token: string | null
): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!response.ok) {
      return null;
    }

    const contentType =
      response.headers.get('content-type')?.split(';')[0]?.trim() ||
      'image/jpeg';
    if (!contentType.startsWith('image/')) {
      return null;
    }

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_INLINE_IMAGE_BYTES) {
      return null;
    }

    const base64 = bytesToBase64(new Uint8Array(buffer));
    return `data:${contentType};base64,${base64}`;
  } catch {
    return null;
  }
}

async function inlinePrivateReadingImages(html: string): Promise<string> {
  const matches = Array.from(
    html.matchAll(/<img\b[^>]*\bsrc=(["'])([^"']+)\1[^>]*>/gi)
  );
  if (matches.length === 0) {
    return html;
  }

  const token = await getToken();
  const replacements = new Map<string, string>();
  const uniqueSources = Array.from(
    new Set(matches.map((match) => match[2]).filter(Boolean))
  );

  await Promise.all(
    uniqueSources.map(async (rawSrc) => {
      const resolvedUrl = resolvePrivateOrLocalImageUrl(rawSrc);
      if (!resolvedUrl) return;
      const dataUri = await fetchImageAsDataUri(resolvedUrl, token);
      if (dataUri) {
        replacements.set(rawSrc, dataUri);
      }
    })
  );

  if (replacements.size === 0) {
    return html;
  }

  return html.replace(
    /(<img\b[^>]*\bsrc=)(["'])([^"']+)\2/gi,
    (full, prefix: string, quote: string, src: string) => {
      const replacement = replacements.get(src);
      return replacement ? `${prefix}${quote}${replacement}${quote}` : full;
    }
  );
}

export function buildReadingPdfDocumentHtml(params: {
  unitTitle?: string;
  moduleTitle?: string;
  learningObjective?: string | null;
  bodyHtml: string;
}): string {
  const unitTitle = escapeHtml(params.unitTitle?.trim() || 'Bacaan Unit');
  const moduleTitle = params.moduleTitle?.trim()
    ? escapeHtml(params.moduleTitle.trim())
    : '';
  const objective = params.learningObjective?.trim()
    ? escapeHtml(params.learningObjective.trim())
    : '';

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    @page {
      size: A4;
      margin: 18mm 16mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 13.5px;
      line-height: 1.65;
      color: ${colors.text};
      background-color: ${colors.surface};
      word-wrap: break-word;
    }
    .doc-header {
      border-bottom: 2px solid ${colors.primary};
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .doc-brand {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: ${colors.primary};
      margin: 0 0 4px 0;
    }
    .doc-module {
      font-size: 12px;
      color: ${colors.textMuted};
      margin: 0 0 4px 0;
    }
    .doc-title {
      font-size: 21px;
      font-weight: 700;
      line-height: 1.3;
      color: ${colors.text};
      margin: 0;
    }
    .objective-box {
      background-color: ${colors.primarySoft};
      border: 1px solid ${colors.primaryBorder};
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 18px;
    }
    .objective-label {
      font-size: 11px;
      font-weight: 700;
      color: ${colors.primary};
      margin: 0 0 4px 0;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .objective-text {
      font-size: 13px;
      color: ${colors.text};
      margin: 0;
    }
    .content h1, .content h2, .content h3, .content h4 {
      color: ${colors.text};
      font-weight: 700;
      line-height: 1.35;
      margin: 16px 0 6px 0;
      break-after: avoid;
      page-break-after: avoid;
    }
    .content h1 { font-size: 19px; }
    .content h2 { font-size: 17px; }
    .content h3 { font-size: 15px; }
    .content h4 { font-size: 14px; }
    .content p {
      margin: 0 0 8px 0;
    }
    .content ul, .content ol {
      margin: 4px 0 10px 0;
      padding-left: 20px;
    }
    .content li {
      margin-bottom: 4px;
    }
    .content li p {
      margin: 0;
    }
    .content blockquote {
      margin: 10px 0;
      padding: 8px 12px;
      border-left: 3px solid ${colors.primary};
      background-color: ${colors.surfaceMuted};
      color: ${colors.textMuted};
    }
    .content pre, .content code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
      background-color: ${colors.surfaceMuted};
      border-radius: 4px;
    }
    .content code {
      padding: 1px 4px;
    }
    .content pre {
      padding: 10px 12px;
      overflow-x: auto;
      white-space: pre-wrap;
      border: 1px solid ${colors.border};
    }
    .content img {
      display: block;
      max-width: 100%;
      height: auto;
      margin: 10px auto;
      border-radius: 8px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .content table {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0;
      font-size: 12.5px;
    }
    .content th, .content td {
      border: 1px solid ${colors.border};
      padding: 6px 8px;
      text-align: left;
      vertical-align: top;
    }
    .content th {
      background-color: ${colors.surfaceMuted};
      font-weight: 700;
    }
    .content a {
      color: ${colors.primary};
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <header class="doc-header">
    <p class="doc-brand">Sinau - Materi Bacaan</p>
    ${moduleTitle ? `<p class="doc-module">${moduleTitle}</p>` : ''}
    <h1 class="doc-title">${unitTitle}</h1>
  </header>
  ${
    objective
      ? `<section class="objective-box">
    <p class="objective-label">Tujuan Pembelajaran</p>
    <p class="objective-text">${objective}</p>
  </section>`
      : ''
  }
  <main class="content">
    ${params.bodyHtml}
  </main>
</body>
</html>`;
}

function buildReadingPdfFilename(unitId: number, unitTitle?: string): string {
  const slug = (unitTitle ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  return slug ? `sinau-unit-${unitId}-${slug}.pdf` : `sinau-unit-${unitId}.pdf`;
}

function findExistingFile(destination: Directory, name: string): File | null {
  try {
    for (const entry of destination.list()) {
      if (entry instanceof File && entry.name === name) {
        return entry;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function generateLocalUnitReadingPdf(params: {
  unitId: number;
  unitTitle?: string;
  moduleTitle?: string;
  learningObjective?: string | null;
  readingHtml: string;
  destination: Directory;
  onProgress?: (percentage: number) => void;
}): Promise<File> {
  params.onProgress?.(20);

  const sanitized = sanitizeHtmlForPrint(params.readingHtml);
  const normalized = normalizeReadingHtml(sanitized);
  const inlinedHtml = await inlinePrivateReadingImages(normalized);
  params.onProgress?.(55);

  const documentHtml = buildReadingPdfDocumentHtml({
    unitTitle: params.unitTitle,
    moduleTitle: params.moduleTitle,
    learningObjective: params.learningObjective,
    bodyHtml: inlinedHtml,
  });

  const printed = await Print.printToFileAsync({
    html: documentHtml,
  });
  params.onProgress?.(85);

  const tempFile = new File(printed.uri);
  try {
    const bytes = await tempFile.bytes();
    if (bytes.length === 0) {
      throw new Error('Berkas PDF lokal yang dihasilkan kosong.');
    }

    const fileName = buildReadingPdfFilename(params.unitId, params.unitTitle);
    const existing = findExistingFile(params.destination, fileName);
    if (existing) {
      try {
        await existing.write(bytes);
        params.onProgress?.(100);
        return existing;
      } catch {
        try {
          existing.delete();
        } catch {
          // Lanjut buat nama berkas baru jika berkas lama tidak bisa ditimpa.
        }
      }
    }

    let targetFile: File;
    try {
      targetFile = params.destination.createFile(fileName, 'application/pdf');
    } catch {
      const uniqueName = buildReadingPdfFilename(
        params.unitId,
        `${params.unitTitle ?? 'bacaan'}-${Date.now()}`
      );
      targetFile = params.destination.createFile(uniqueName, 'application/pdf');
    }

    await targetFile.write(bytes);
    params.onProgress?.(100);
    return targetFile;
  } finally {
    try {
      tempFile.delete();
    } catch {
      // Abaikan kegagalan hapus berkas sementara di cache.
    }
  }
}

