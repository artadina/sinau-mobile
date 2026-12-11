const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  apos: "'",
  bull: '•',
  copy: '©',
  deg: '°',
  gt: '>',
  hellip: '…',
  laquo: '«',
  ldquo: '“',
  lsquo: '‘',
  lt: '<',
  mdash: '—',
  nbsp: ' ',
  ndash: '–',
  quot: '"',
  raquo: '»',
  rdquo: '”',
  reg: '®',
  rsquo: '’',
  times: '×',
};

export function decodeHtmlEntities(value: string): string {
  return value.replace(
    /&([a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);/g,
    (match, entity: string) => {
      if (entity.startsWith('#x') || entity.startsWith('#X')) {
        const codePoint = Number.parseInt(entity.slice(2), 16);
        return Number.isFinite(codePoint)
          ? String.fromCodePoint(codePoint)
          : match;
      }
      if (entity.startsWith('#')) {
        const codePoint = Number.parseInt(entity.slice(1), 10);
        return Number.isFinite(codePoint)
          ? String.fromCodePoint(codePoint)
          : match;
      }
      return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
    }
  );
}

export function hasHtmlTags(value: string | null | undefined): boolean {
  if (!value) return false;
  return /<\/?[a-z][a-z0-9-]*(?:\s[^>]*)?>/i.test(value);
}

export function normalizeCompactHtml(html: string): string {
  const cleaned = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, '')
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object\b[^>]*>[\s\S]*?<\/object>/gi, '')
    .replace(/<embed\b[^>]*\/?>/gi, '')
    .replace(/<form\b[^>]*>[\s\S]*?<\/form>/gi, '')
    .replace(
      /<p(?:\s[^>]*)?>\s*(?:<br\s*\/?>|&nbsp;|\u00a0|\s)*<\/p>/gi,
      ''
    )
    .replace(/(?:<br\s*\/?>\s*){2,}/gi, '<br />')
    .replace(
      /<li(\b[^>]*)>([\s\S]*?)<\/li>/gi,
      (_match, attrs: string, inner: string) => {
        const compact = inner
          .replace(/<\/p>\s*<p(?:\s[^>]*)?>/gi, '<br />')
          .replace(/<\/?p(?:\s[^>]*)?>/gi, '')
          .trim();
        return `<li${attrs}>${compact}</li>`;
      }
    )
    .trim();

  // If the entire snippet is wrapped in one <p>...</p> with no nested block elements,
  // unwrap it into a <span> so it inherits exact typography without extra bottom margin.
  const singleParagraphMatch = cleaned.match(/^<p(?:\s[^>]*)?>([\s\S]*)<\/p>$/i);
  if (singleParagraphMatch) {
    const inner = singleParagraphMatch[1];
    if (!/<\/?(?:p|ul|ol|li|blockquote|pre|div|h[1-6])\b/i.test(inner)) {
      return `<span>${inner.trim()}</span>`;
    }
  }

  return cleaned;
}

export function htmlToPlainText(value: string | null | undefined): string {
  if (!value) return '';

  const withLineBreaks = value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|blockquote|h[1-6]|tr)>/gi, '\n')
    .replace(/<li(?:\s[^>]*)?>/gi, '• ')
    .replace(/<[^>]+>/g, '');

  return decodeHtmlEntities(withLineBreaks)
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

