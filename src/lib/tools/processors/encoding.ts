import type { ToolValues } from '../types';

function toBase64Utf8(value: string) {
  const bytes = new TextEncoder().encode(value); let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
function fromBase64Utf8(value: string) {
  const binary = atob(value.replace(/\s/g, ''));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}
export function convertBase64(value: string, action: string) { return action === 'decode' ? fromBase64Utf8(value) : toBase64Utf8(value); }
export function convertUrl(value: string, action: string) { return action === 'decode' ? decodeURIComponent(value) : encodeURIComponent(value); }
function decodeBase64Url(value: string) { return fromBase64Utf8(value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=')); }
export function decodeJwt(token: string) {
  const parts = token.trim().split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1]) throw new Error('A JWT must contain three dot-separated segments.');
  const header = JSON.parse(decodeBase64Url(parts[0])); const payload = JSON.parse(decodeBase64Url(parts[1]));
  const exp = typeof payload.exp === 'number' ? new Date(payload.exp * 1000).toISOString() : 'No expiration (exp) claim found.';
  return `HEADER\n${JSON.stringify(header, null, 2)}\n\nPAYLOAD\n${JSON.stringify(payload, null, 2)}\n\nEXPIRATION\n${exp}\n\nSECURITY NOTE\nDecoding does not verify the signature.`;
}
export async function generateHash(value: string, algorithm: string) {
  const digest = await crypto.subtle.digest(algorithm, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
export function generateUuids(countText: string) {
  const count = Number.parseInt(countText || '1', 10);
  if (!Number.isInteger(count) || count < 1 || count > 100) throw new Error('Choose a whole number between 1 and 100.');
  return Array.from({ length: count }, () => crypto.randomUUID()).join('\n');
}
const namedEntities: Record<string,string> = { amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0',copy:'\u00a9',reg:'\u00ae',mdash:'\u2014',ndash:'\u2013',hellip:'\u2026' };
export function convertHtmlEntities(value: string, action: string) {
  if (action === 'encode') return value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  return value.replace(/&(#(?:x[\da-f]+|\d+)|[a-z]+);/gi, (whole, ref: string) => {
    if (ref[0] === '#') { const hex = ref[1]?.toLowerCase() === 'x'; const point = Number.parseInt(ref.slice(hex ? 2 : 1), hex ? 16 : 10); try { return Number.isFinite(point) ? String.fromCodePoint(point) : whole; } catch { return whole; } }
    return namedEntities[ref.toLowerCase()] ?? whole;
  });
}
export function encodingOperation(id: string, values: ToolValues): string | Promise<string> {
  const input = String(values.input ?? '');
  switch (id) {
    case 'base64-encoder-decoder': return convertBase64(input, String(values.action ?? 'encode'));
    case 'url-encoder-decoder': return convertUrl(input, String(values.action ?? 'encode'));
    case 'jwt-decoder': return decodeJwt(input);
    case 'hash-generator': return generateHash(input, String(values.algorithm ?? 'SHA-256'));
    case 'uuid-generator': return generateUuids(String(values.count ?? '1'));
    case 'html-entity-encoder-decoder': return convertHtmlEntities(input, String(values.action ?? 'encode'));
    default: throw new Error('This encoding tool is not registered.');
  }
}
