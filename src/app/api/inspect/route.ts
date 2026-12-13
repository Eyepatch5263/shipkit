import { NextRequest, NextResponse } from 'next/server';
import http from 'node:http';
import https from 'node:https';
import type { RequestOptions as HttpOptions } from 'node:http';
import { pinnedLookup, PublicTargetError, validatePublicUrl } from '@/lib/server/public-target';
import { rateLimit, requestKey } from '@/lib/server/rate-limit';

export const runtime = 'nodejs';
const BODY_LIMIT = 1_500_000, MAX_REDIRECTS = 8, TIMEOUT_MS = 8000, TOTAL_TIMEOUT_MS = 25_000;
type FetchResult = { status: number; headers: Record<string, string>; body: string; url: string };

function requestOnce(url: URL, host: string, addresses: string[], deadlineAt: number): Promise<FetchResult> {
  return new Promise((resolve, reject) => {
    const timeBudget = Math.min(TIMEOUT_MS, deadlineAt - Date.now());
    if (timeBudget <= 0) return reject(new Error('The site inspection exceeded its total time limit.'));
    const client = url.protocol === 'https:' ? https : http;
    const opts: HttpOptions = { protocol: url.protocol, hostname: host, port: Number(url.port || (url.protocol === 'https:' ? 443 : 80)), path: `${url.pathname}${url.search}`, method: 'GET', headers: { 'User-Agent': 'ShipKitInspector/1.0 (+public read-only metadata check)', Accept: 'text/html,application/xhtml+xml,application/xml,text/plain;q=0.9,*/*;q=0.1', 'Accept-Encoding': 'identity' }, lookup: pinnedLookup(addresses), timeout: TIMEOUT_MS, agent: false };
    const req = client.request(opts, (res) => {
      const status = res.statusCode ?? 0;
      const headers = Object.fromEntries(Object.entries(res.headers).map(([key, value]) => [key, Array.isArray(value) ? value.join(', ') : String(value ?? '')]));
      const contentType = (headers['content-type'] ?? '').toLowerCase();
      let size = 0; const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => { size += chunk.length; if (size > BODY_LIMIT) { req.destroy(new Error('Response exceeded the 1.5 MB limit.')); return; } chunks.push(chunk); });
      res.on('end', () => { clearTimeout(hardTimeout); resolve({ status, headers, body: /html|xml|text/.test(contentType) && (headers['content-encoding'] ?? 'identity') === 'identity' ? Buffer.concat(chunks).toString('utf8') : '', url: url.toString() }); });
    });
    const hardTimeout = setTimeout(() => req.destroy(new Error('The public-site request exceeded its hard time limit.')), timeBudget);
    req.on('timeout', () => req.destroy(new Error('The public site did not respond within 8 seconds.')));
    req.on('error', (error) => { clearTimeout(hardTimeout); reject(error); }); req.end();
  });
}
function metaTags(html: string) {
  const result: Record<string, string> = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attrs: Record<string, string> = {};
    for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gi)) attrs[match[1]!.toLowerCase()] = match[3]!;
    const key = (attrs.property || attrs.name || '').toLowerCase(); if (key && attrs.content && !result[key]) result[key] = attrs.content;
  }
  return result;
}
function one(html: string, regex: RegExp) { return regex.exec(html)?.[1]?.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim() ?? ''; }
function canonicalUrl(html: string) {
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const attrs: Record<string, string> = {};
    for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
      attrs[match[1]!.toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? '';
    }
    if ((attrs.rel ?? '').toLowerCase().split(/\s+/).includes('canonical') && attrs.href) return attrs.href;
  }
  return '';
}

async function inspectResource(initial: URL, deadlineAt: number) {
  let current = initial; const seen = new Set<string>();
  for (let i = 0; i <= 3; i++) {
    const target = await validatePublicUrl(current.toString(), deadlineAt);
    if (seen.has(target.url.toString())) throw new PublicTargetError('A redirect loop was detected.');
    seen.add(target.url.toString());
    const response = await requestOnce(target.url, target.hostname, target.addresses, deadlineAt);
    const location = response.headers.location;
    if (response.status >= 300 && response.status < 400 && location) {
      if (i === 3) throw new PublicTargetError('Resource redirect limit reached.');
      current = new URL(location, target.url); continue;
    }
    return response;
  }
  throw new PublicTargetError('Resource could not be inspected.');
}
async function inspect(initial: string, deadlineAt: number) {
  const start = Date.now(); let current = new URL(initial); const seen = new Set<string>();
  const redirects: Array<{ url: string; status: number; location: string }> = []; let response: FetchResult | undefined;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const target = await validatePublicUrl(current.toString(), deadlineAt);
    if (seen.has(target.url.toString())) throw new PublicTargetError('A redirect loop was detected.');
    seen.add(target.url.toString()); response = await requestOnce(target.url, target.hostname, target.addresses, deadlineAt);
    const location = response.headers.location;
    if (response.status >= 300 && response.status < 400 && location) {
      if (i === MAX_REDIRECTS) throw new PublicTargetError('Redirect limit reached (8).');
      const next = new URL(location, target.url); redirects.push({ url: target.url.toString(), status: response.status, location: next.toString() }); current = next; continue;
    }
    current = target.url; break;
  }
  if (!response) throw new PublicTargetError('No response received.');
  const html = response.body, tags = metaTags(html);
  const title = one(html, /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);
  const canonical = canonicalUrl(html);
  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi)].slice(0, 100).map((match) => ({ level: Number(match[1]), text: (match[2] ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }));
  const headers = response.headers;
  const securityHeaders = ['strict-transport-security', 'content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'permissions-policy'];
  const headerReport = Object.fromEntries(securityHeaders.map((key) => [key, headers[key] ?? 'missing']));
  const recommendations: string[] = [];
  if (!title) recommendations.push('Add a descriptive <title>.');
  if (!tags.description) recommendations.push('Add a meta description.');
  if (!canonical) recommendations.push('Declare a canonical URL.');
  if (!headings.some((heading) => heading.level === 1)) recommendations.push('Add one descriptive H1 heading.');
  if (!headers['strict-transport-security'] && current.protocol === 'https:') recommendations.push('Consider Strict-Transport-Security after confirming HTTPS works across the domain.');
  if (!headers['content-security-policy']) recommendations.push('Review whether a Content-Security-Policy is appropriate for this site.');
  const [robotsResult, sitemapResult] = await Promise.allSettled([
    inspectResource(new URL('/robots.txt', current), deadlineAt),
    inspectResource(new URL('/sitemap.xml', current), deadlineAt),
  ]);
  const resource = (result: PromiseSettledResult<FetchResult>) => result.status === 'fulfilled'
    ? { available: result.value.status >= 200 && result.value.status < 300, status: result.value.status, finalUrl: result.value.url }
    : { available: false, status: null, error: 'The public resource could not be checked.' };
  return { requestedUrl: initial, finalUrl: current.toString(), status: response.status, redirects, title, description: tags.description ?? '', canonical, headings, openGraph: Object.fromEntries(Object.entries(tags).filter(([key]) => key.startsWith('og:'))), twitter: Object.fromEntries(Object.entries(tags).filter(([key]) => key.startsWith('twitter:'))), https: current.protocol === 'https:', headers: { ...headerReport, 'cache-control': headers['cache-control'] ?? '', 'content-encoding': headers['content-encoding'] ?? 'identity', 'content-type': headers['content-type'] ?? '' }, robots: resource(robotsResult), sitemap: resource(sitemapResult), recommendations, elapsedMs: Date.now() - start };
}

export async function GET(req: NextRequest) {
  const rate = rateLimit(requestKey(req.headers, 'inspect'), 10, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: 'Site inspection limit reached. Wait a minute before trying again.' }, { status: 429, headers: { 'Cache-Control': 'no-store' } });
  const raw = req.nextUrl.searchParams.get('url');
  if (!raw || raw.length > 2048) return NextResponse.json({ error: 'Enter a URL under 2,048 characters.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  try { const report = await inspect(raw, Date.now() + TOTAL_TIMEOUT_MS); return NextResponse.json(report, { headers: { 'Cache-Control': 'no-store' } }); }
  catch (error) { const message = error instanceof PublicTargetError ? error.message : error instanceof Error ? error.message : 'The public site could not be inspected.'; const status = error instanceof PublicTargetError ? 400 : 502; return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } }); }
}
