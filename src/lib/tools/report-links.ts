export type ReportTextPart = { text: string; href?: string };

/** Parse Markdown links from Lighthouse text while allowing only absolute HTTP(S) destinations. */
export function parseReportLinks(text: string): ReportTextPart[] {
  const parts: ReportTextPart[] = [];
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi;
  let cursor = 0;

  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    const full = match[0] ?? '';
    const label = match[1] ?? full;
    const rawHref = match[2] ?? '';
    if (start > cursor) parts.push({ text: text.slice(cursor, start) });

    let href: string | null = null;
    try {
      const url = new URL(rawHref);
      if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) href = url.toString();
    } catch {
      // Leave malformed or unsupported links as plain text.
    }
    parts.push(href ? { text: label, href } : { text: full });
    cursor = start + full.length;
  }

  if (cursor < text.length) parts.push({ text: text.slice(cursor) });
  return parts;
}
