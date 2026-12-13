import { NextRequest, NextResponse } from 'next/server';
import { PublicTargetError, validatePublicUrl } from '@/lib/server/public-target';
import { rateLimit, requestKey } from '@/lib/server/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const API_ENDPOINT = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'] as const;
const METRIC_IDS = new Set(['first-contentful-paint', 'largest-contentful-paint', 'speed-index', 'total-blocking-time', 'cumulative-layout-shift']);
const MAX_URL_LENGTH = 2048;
const MAX_RESPONSE_BYTES = 5_000_000;

type AnyRecord = Record<string, any>;
const isRecord = (value: unknown): value is AnyRecord => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

function responseError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function readBoundedRequest(request: Request) {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) {
        await reader.cancel().catch(() => undefined);
        throw new RangeError('Request body is too large.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder().decode(bytes);
}

async function readBoundedJson(response: Response) {
  if (!response.body) throw new Error('Google returned an empty response.');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_RESPONSE_BYTES) {
      await reader.cancel();
      throw new Error('Google returned a response larger than the allowed limit.');
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes)) as AnyRecord;
}

function projectResult(data: AnyRecord, strategy: 'mobile' | 'desktop') {
  const lighthouse = isRecord(data.lighthouseResult) ? data.lighthouseResult : {};
  const rawCategories = isRecord(lighthouse.categories) ? lighthouse.categories : {};
  const rawAudits = isRecord(lighthouse.audits) ? lighthouse.audits : {};
  const categories = Object.fromEntries(CATEGORIES.map((id) => {
    const category = isRecord(rawCategories[id]) ? rawCategories[id] : {};
    const refs = Array.isArray(category.auditRefs) ? category.auditRefs : [];
    const findings = refs.flatMap((ref: AnyRecord) => {
      const audit = isRecord(rawAudits[ref.id]) ? rawAudits[ref.id] : null;
      if (!audit) return [];
      const failed = typeof audit.score === 'number' && audit.score < 1 && audit.scoreDisplayMode !== 'notApplicable';
      if (!failed) return [];
      const details = isRecord(audit.details) ? audit.details : {};
      return [{
        id: String(audit.id ?? ref.id),
        title: String(audit.title ?? ref.id ?? 'Audit finding'),
        description: typeof audit.description === 'string' ? audit.description : '',
        score: typeof audit.score === 'number' ? audit.score : null,
        scoreDisplayMode: String(audit.scoreDisplayMode ?? ''),
        displayValue: typeof audit.displayValue === 'string' ? audit.displayValue : '',
        explanation: typeof audit.explanation === 'string' ? audit.explanation : '',
        numericValue: typeof audit.numericValue === 'number' ? audit.numericValue : null,
        numericUnit: typeof audit.numericUnit === 'string' ? audit.numericUnit : '',
        savingsMs: typeof details.overallSavingsMs === 'number' ? details.overallSavingsMs : null,
        savingsBytes: typeof details.overallSavingsBytes === 'number' ? details.overallSavingsBytes : null,
        group: typeof ref.group === 'string' ? ref.group : '',
      }];
    });
    return [id, {
      id,
      title: String(category.title ?? id),
      score: typeof category.score === 'number' ? category.score : null,
      description: typeof category.description === 'string' ? category.description : '',
      audits: findings.slice(0, 120),
    }];
  }));
  const metrics: AnyRecord = {};
  for (const id of METRIC_IDS) {
    const audit = isRecord(rawAudits[id]) ? rawAudits[id] : null;
    if (audit) metrics[id] = {
      title: String(audit.title ?? id),
      score: typeof audit.score === 'number' ? audit.score : null,
      displayValue: typeof audit.displayValue === 'string' ? audit.displayValue : '',
      numericValue: typeof audit.numericValue === 'number' ? audit.numericValue : null,
      numericUnit: typeof audit.numericUnit === 'string' ? audit.numericUnit : '',
      description: typeof audit.description === 'string' ? audit.description : '',
    };
  }
  return {
    source: 'Google PageSpeed Insights API · Lighthouse lab data',
    strategy,
    requestedUrl: String(lighthouse.requestedUrl ?? data.id ?? ''),
    finalUrl: String(lighthouse.finalUrl ?? ''),
    lighthouseVersion: String(lighthouse.lighthouseVersion ?? ''),
    fetchTime: String(lighthouse.fetchTime ?? data.analysisUTCTimestamp ?? ''),
    runWarnings: Array.isArray(lighthouse.runWarnings) ? lighthouse.runWarnings.slice(0, 20) : [],
    categories,
    metrics,
    crux: {
      page: isRecord(data.loadingExperience) && isRecord(data.loadingExperience.metrics) && Object.keys(data.loadingExperience.metrics).length > 0 ? data.loadingExperience : null,
      origin: isRecord(data.originLoadingExperience) && isRecord(data.originLoadingExperience.metrics) && Object.keys(data.originLoadingExperience.metrics).length > 0 ? data.originLoadingExperience : null,
    },
  };
}

export async function POST(request: NextRequest) {
  if (Number(request.headers.get('content-length') ?? 0) > 8192) return responseError('Request body is too large.', 413);
  let body: unknown;
  try {
    body = JSON.parse(await readBoundedRequest(request));
  } catch (error) {
    if (error instanceof RangeError) return responseError(error.message, 413);
    return responseError('Send a valid JSON request containing a URL and strategy.', 400);
  }
  if (!isRecord(body)) return responseError('Send a valid JSON request containing a URL and strategy.', 400);
  const apiKey = process.env.GOOGLE_PAGESPEED_API_KEY;
  if (!apiKey) return responseError('Website Audit is not configured yet. Add GOOGLE_PAGESPEED_API_KEY on the server to enable genuine Lighthouse results.', 503);
  const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
  if (!rawUrl || rawUrl.length > MAX_URL_LENGTH) return responseError(`Enter a public URL no longer than ${MAX_URL_LENGTH} characters.`, 400);
  const strategy = body.strategy === 'desktop' ? 'desktop' : body.strategy === 'mobile' ? 'mobile' : null;
  if (!strategy) return responseError('Choose either the mobile or desktop audit strategy.', 400);

  try {
    const rate = rateLimit(requestKey(request.headers, 'pagespeed'), 5, 60_000);
    if (!rate.allowed) return responseError('ShipKit audit limit reached. Wait a minute before trying again.', 429);
    // Validate the target before asking Google's service to fetch it. Google performs its own DNS resolution.
    const target = await validatePublicUrl(rawUrl);

    const query = new URLSearchParams({ url: target.url.toString(), strategy, key: apiKey });
    for (const category of CATEGORIES) query.append('category', category);
    const upstream = await fetch(`${API_ENDPOINT}?${query.toString()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(45_000),
      headers: { Accept: 'application/json' },
    });
    if (!upstream.ok) {
      if (upstream.status === 429) return responseError('Google PageSpeed quota is temporarily exhausted. Try again later or check the API quota in Google Cloud.', 429);
      if (upstream.status === 400) return responseError('Google PageSpeed could not audit this page. Check that it is publicly reachable and try again.', 422);
      if (upstream.status === 403) return responseError('Google PageSpeed rejected the request. Check that the API is enabled and the server key is configured correctly.', 503);
      return responseError('Google PageSpeed is temporarily unavailable. Please try again later.', 502);
    }
    const data = await readBoundedJson(upstream);
    if (!isRecord(data.lighthouseResult) || !isRecord(data.lighthouseResult.categories)) return responseError('Google returned an incomplete Lighthouse report. Try again later.', 502);
    return NextResponse.json(projectResult(data, strategy), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof PublicTargetError) return responseError(error.message, 400);
    if (error instanceof Error && error.name === 'TimeoutError') return responseError('Google PageSpeed took too long to respond. Please try again.', 504);
    if (error instanceof SyntaxError) return responseError('Google returned an unreadable audit response. Please try again.', 502);
    return responseError('The public page could not be audited. Check that it is reachable and try again.', 502);
  }
}
