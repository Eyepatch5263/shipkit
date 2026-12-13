'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Clipboard, Download, ExternalLink, Printer, Search } from 'lucide-react';
import { parseReportLinks } from '@/lib/tools/report-links';

type Finding = { id: string; title: string; description: string; score: number | null; scoreDisplayMode: string; displayValue: string; explanation: string; numericValue: number | null; numericUnit: string; savingsMs: number | null; savingsBytes: number | null; group: string };
type LighthouseCategory = { id: string; title: string; score: number | null; description: string; audits: Finding[] };
type Metric = { title: string; score: number | null; displayValue: string; numericValue: number | null; numericUnit: string; description: string };
type LighthouseReport = { source: string; strategy: 'mobile' | 'desktop'; requestedUrl: string; finalUrl: string; lighthouseVersion: string; fetchTime: string; runWarnings: string[]; categories: Record<string, LighthouseCategory>; metrics: Record<string, Metric>; crux: { page: any | null; origin: any | null } };
type ApiData = { data: any | null; error?: string };
type AuditReport = { lighthouse: LighthouseReport | null; technical: { inspection: ApiData; ssl: ApiData; dns: ApiData }; createdAt: string };

const categoryOrder = ['performance', 'accessibility', 'best-practices', 'seo'] as const;
const categoryLabels: Record<string, string> = { performance: 'Performance', accessibility: 'Accessibility', 'best-practices': 'Best Practices', seo: 'SEO' };
const metricOrder = ['first-contentful-paint', 'largest-contentful-paint', 'speed-index', 'total-blocking-time', 'cumulative-layout-shift'] as const;
const scoreValue = (value: number | null) => value === null ? null : Math.round(value * 100);
function scoreClass(value: number | null) { const score = scoreValue(value); return score === null ? 'score-neutral' : score >= 90 ? 'score-good' : score >= 50 ? 'score-warn' : 'score-bad'; }
function normalizeUrl(value: string) { const trimmed = value.trim(); if (!trimmed) throw new Error('Enter a public website URL to audit.'); const withScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`; const parsed = new URL(withScheme); if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Only public HTTP and HTTPS websites can be audited.'); return parsed.toString(); }
async function getJson(url: string, signal: AbortSignal): Promise<ApiData> { try { const response = await fetch(url, { cache: 'no-store', signal }); const data = await response.json(); return response.ok ? { data } : { data: null, error: data.error ?? `Request failed (${response.status}).` }; } catch (error) { return { data: null, error: error instanceof Error ? error.message : 'The technical check could not be completed.' }; } }
async function getDns(host: string, signal: AbortSignal): Promise<ApiData> {
  const types = ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'NS', 'CAA', 'SOA'];
  try {
    const entries = await Promise.all(types.map(async (type) => {
      try {
        const response = await fetch(`/api/dns?host=${encodeURIComponent(host)}&type=${type}`, { cache: 'no-store', signal });
        const data = await response.json();
        return [type, { records: data.records ?? [], error: response.ok ? '' : data.error ?? `Lookup failed (${response.status}).` }] as const;
      } catch (error) { return [type, { records: [], error: error instanceof Error ? error.message : 'Lookup failed.' }] as const; }
    }));
    return { data: { hostname: host, recordsByType: Object.fromEntries(entries) } };
  } catch (error) { return { data: null, error: error instanceof Error ? error.message : 'DNS lookups could not be completed.' }; }
}
function safeFilename(url: string) { try { return new URL(url).hostname.replace(/[^a-z0-9.-]/gi, '-') || 'website'; } catch { return 'website'; } }

export function WebsiteAuditStudio() {
  const [url, setUrl] = useState('');
  const [strategy, setStrategy] = useState<'mobile' | 'desktop'>('mobile');
  const [busy, setBusy] = useState(false);
  const [technicalBusy, setTechnicalBusy] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState<AuditReport | null>(null);
  const [notice, setNotice] = useState('');
  const [autoRun, setAutoRun] = useState(false);
  const [autoTechnical, setAutoTechnical] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedUrl = params.get('url') || params.get('host');
    const technicalOnly = params.get('section') === 'technical';
    if (requestedUrl) { setUrl(requestedUrl); setAutoTechnical(technicalOnly); setAutoRun(true); }
    else if (technicalOnly) {
      setAutoTechnical(true);
      setNotice('Technical checks are independent of Lighthouse. Enter a public URL and choose Run technical checks only.');
      window.setTimeout(() => document.getElementById('audit-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0);
    }
    if (params.get('strategy') === 'desktop') setStrategy('desktop');
  }, []);

  useEffect(() => {
    if (!autoRun) return;
    setAutoRun(false);
    void run(undefined, autoTechnical);
  }, [autoRun, autoTechnical]);

  async function run(event?: FormEvent<HTMLFormElement>, technicalOnly = false) {
    event?.preventDefault();
    setBusy(true); setTechnicalBusy(technicalOnly); setError(''); setNotice(''); setReport(null);
    let normalized: string;
    try { normalized = normalizeUrl(url); setUrl(normalized); }
    catch (e) { setError(e instanceof Error ? e.message : 'Enter a valid public website URL.'); setBusy(false); return; }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 50_000);
    try {
      const host = new URL(normalized).hostname;
      const inspectionPromise = getJson(`/api/inspect?url=${encodeURIComponent(normalized)}`, controller.signal);
      const sslPromise = getJson(`/api/ssl?host=${encodeURIComponent(host)}`, controller.signal);
      const dnsPromise = getDns(host, controller.signal);
      if (technicalOnly) {
        const [inspection, ssl, dns] = await Promise.all([inspectionPromise, sslPromise, dnsPromise]);
        setReport({ lighthouse: null, technical: { inspection, ssl, dns }, createdAt: new Date().toISOString() });
        setNotice('Technical checks completed independently. No Lighthouse scores were requested.');
        return;
      }
      const lighthousePromise = fetch('/api/pagespeed', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: normalized, strategy }), cache: 'no-store', signal: controller.signal })
        .then(async (response) => ({ response, body: await response.json() }))
        .catch((error) => ({ response: null, body: { error: error instanceof Error ? error.message : 'Google PageSpeed could not be reached.' } }));
      const [pageSpeed, inspection, ssl, dns] = await Promise.all([lighthousePromise, inspectionPromise, sslPromise, dnsPromise]);
      const technical = { inspection, ssl, dns };
      if (!pageSpeed.response?.ok) {
        setReport({ lighthouse: null, technical, createdAt: new Date().toISOString() });
        throw new Error(pageSpeed.body.error ?? (pageSpeed.response ? `PageSpeed audit failed (${pageSpeed.response.status}).` : 'Google PageSpeed could not be reached.'));
      }
      setReport({ lighthouse: pageSpeed.body, technical, createdAt: new Date().toISOString() });
      setNotice('Audit completed. Lighthouse and technical checks are shown as separate data sources.');
    } catch (e) {
      setError(e instanceof Error && e.name === 'AbortError' ? 'The audit took too long to complete. Please try again.' : e instanceof Error ? e.message : 'The audit could not be completed.');
    } finally {
      window.clearTimeout(timeout); setBusy(false); setTechnicalBusy(false);
    }
  }

  function reportJson() {
    if (!report) return '';
    return JSON.stringify({ ...report, attribution: 'Generated by ShipKit Website Audit Studio' }, null, 2);
  }
  async function copySummary() {
    if (!report) return;
    const lighthouse = report.lighthouse;
    const reportUrl = lighthouse?.finalUrl || lighthouse?.requestedUrl || report.technical.inspection.data?.finalUrl || url;
    const scores = lighthouse ? categoryOrder.map((id) => `${categoryLabels[id]}: ${scoreValue(lighthouse.categories[id]?.score) ?? 'not provided'}`).join(' · ') : 'Lighthouse scores: not requested';
    const source = lighthouse ? `Google PageSpeed Insights / Lighthouse${lighthouse.crux.page ? ' · CrUX field data available' : ' · CrUX page field data unavailable'}` : 'ShipKit technical checks only';
    await navigator.clipboard.writeText(`Website audit: ${reportUrl}\n${scores}\n${source}\nGenerated by ShipKit Website Audit Studio`);
    setNotice('Audit summary copied.');
  }
  function downloadJson() {
    if (!report) return;
    const blob = new Blob([reportJson()], { type: 'application/json;charset=utf-8' });
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `shipkit-audit-${safeFilename(report.lighthouse?.finalUrl || report.technical.inspection.data?.finalUrl || url)}.json`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  const lighthouse = report?.lighthouse;
  return <section className="audit-studio" aria-label="Website Audit Studio">
    <form id="audit-form" className="audit-form panel" onSubmit={run}>
      <div className="audit-form-title"><div><div className="kicker">RUN A REAL AUDIT</div><h2>One URL. One useful report.</h2></div><span className="tool-badge">No account required</span></div>
      <label className="field-wrap" htmlFor="audit-url"><span className="field-label">Public website URL</span><input className="field-control audit-url" id="audit-url" type="text" inputMode="url" autoComplete="url" placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} required /><small className="notice">Public HTTP(S) pages only. Private, localhost and authenticated sites are not supported.</small></label>
      <fieldset className="strategy-choice"><legend className="field-label">Device profile</legend><label className={strategy === 'mobile' ? 'strategy-option selected' : 'strategy-option'}><input type="radio" name="strategy" value="mobile" checked={strategy === 'mobile'} onChange={() => setStrategy('mobile')} /><span><strong>Mobile</strong><small>Emulated mobile device and network</small></span></label><label className={strategy === 'desktop' ? 'strategy-option selected' : 'strategy-option'}><input type="radio" name="strategy" value="desktop" checked={strategy === 'desktop'} onChange={() => setStrategy('desktop')} /><span><strong>Desktop</strong><small>Desktop browser profile</small></span></label></fieldset>
      <div className="audit-submit-row"><div className="audit-run-actions"><button className="button" type="submit" disabled={busy}><Search size={16}/>{busy ? 'Running audit…' : 'Run Audit'}</button><button className="button-outline" type="button" disabled={busy} onClick={() => void run(undefined, true)}>Run technical checks only</button></div><span className="notice">Lighthouse uses Google PageSpeed Insights. Technical checks can run without it.</span></div>
      {busy && <div className="audit-progress" role="status"><span className="loading-dot"/>{technicalBusy ? 'Checking public HTTP, TLS, DNS and page metadata…' : 'Google is loading the public page and running Lighthouse. Keep this tab open.'}</div>}
      {error && <div className="error" role="alert">{error}</div>}
    </form>

    {report && <div className="audit-report" aria-live="polite">
      <header className="report-header panel"><div><div className="kicker">{lighthouse ? `AUDIT REPORT · ${lighthouse.strategy.toUpperCase()}` : 'TECHNICAL CHECK REPORT'}</div><h2>{lighthouse?.finalUrl || lighthouse?.requestedUrl || report.technical.inspection.data?.finalUrl || url}</h2><p>{lighthouse ? `Lab data from Google PageSpeed Insights / Lighthouse · ${lighthouse.fetchTime ? new Date(lighthouse.fetchTime).toLocaleString() : new Date(report.createdAt).toLocaleString()} ${lighthouse.lighthouseVersion ? `· Lighthouse ${lighthouse.lighthouseVersion}` : ''}` : `Separate ShipKit public HTTP, TLS and DNS checks · ${new Date(report.createdAt).toLocaleString()}`}</p></div><div className="report-actions"><button className="button-outline" type="button" onClick={() => void copySummary()}><Clipboard size={15}/>Copy summary</button><button className="button-outline" type="button" onClick={downloadJson}><Download size={15}/>JSON</button><button className="button-outline" type="button" onClick={() => window.print()}><Printer size={15}/>Print / PDF</button></div></header>
      {lighthouse && lighthouse.runWarnings.length > 0 && <div className="audit-warnings"><strong>Google reported a run warning</strong>{lighthouse.runWarnings.map((warning, i) => <p key={i}><ReportText text={warning}/></p>)}</div>}
      {lighthouse && <>
        <section className="score-grid" aria-label="Lighthouse category scores">{categoryOrder.map((id) => { const category = lighthouse.categories[id]; const score = scoreValue(category?.score ?? null); return <a href={`#${id === 'performance' ? 'performance' : `audit-${id}`}`} className={`score-card panel ${scoreClass(category?.score ?? null)}`} key={id}><span>{categoryLabels[id]}</span><strong>{score === null ? '—' : score}</strong><small>{score === null ? 'Not provided' : 'Lighthouse score'}</small></a>; })}</section>
        <section className="report-section panel" id="performance"><div className="report-section-head"><div><div className="kicker">LAB DATA · LIGHTHOUSE</div><h3>Performance metrics</h3><p>Measured in this single simulated run. These are not real-user field measurements.</p></div></div><div className="metric-grid">{metricOrder.map((id) => { const metric = lighthouse.metrics[id]; const category = lighthouse.categories.performance?.audits?.find((audit) => audit.id === id); return <article className="metric-card" key={id}><div className="metric-title">{metric?.title ?? category?.title ?? id.replaceAll('-', ' ')}</div><strong className={scoreClass(metric?.score ?? category?.score ?? null)}>{metric?.displayValue || category?.displayValue || 'Not provided'}</strong><p><ReportText text={metric?.description || category?.description || 'This metric was not included in the returned Lighthouse data.'}/></p></article>; })}</div>
          <Findings category={lighthouse.categories.performance} label="Performance diagnostics and opportunities"/>
        </section>
        {categoryOrder.slice(1).map((id) => <section className="report-section panel" id={`audit-${id}`} key={id}><div className="report-section-head"><div><div className="kicker">LIGHTHOUSE CATEGORY</div><h3>{categoryLabels[id]}</h3><p><ReportText text={lighthouse.categories[id]?.description || 'Findings supplied by the Google Lighthouse report.'}/></p></div><strong className={`category-score ${scoreClass(lighthouse.categories[id]?.score ?? null)}`}>{scoreValue(lighthouse.categories[id]?.score ?? null) ?? '—'}</strong></div><Findings category={lighthouse.categories[id]} label={`${categoryLabels[id]} findings`}/></section>)}
        <section className="report-section panel crux-section"><div className="report-section-head"><div><div className="kicker">FIELD DATA · CRUX</div><h3>Real-user experience</h3><p>CrUX is aggregated from eligible Chrome users and is independent from Lighthouse lab data.</p></div></div><Crux experience={lighthouse.crux.page} label="This page"/><Crux experience={lighthouse.crux.origin} label="This origin"/></section>
      </>}
      <TechnicalChecks checks={report.technical} hasLighthouse={Boolean(lighthouse)}/>
      <p className="report-attribution">ShipKit Website Audit Studio · {lighthouse ? 'Lighthouse and technical checks are separate data sources.' : 'Technical checks only; no Lighthouse scores were inferred.'} No audit report is stored publicly.</p>
    </div>}
    {notice && <p className="notice audit-notice" role="status">{notice}</p>}
  </section>;
}

function ReportText({ text }: { text: string }) {
  return <>{parseReportLinks(text).map((part, index) => part.href
    ? <a className="audit-report-link" href={part.href} target="_blank" rel="noopener noreferrer" key={index}>{part.text}<ExternalLink size={11} aria-hidden="true"/></a>
    : <span key={index}>{part.text}</span>)}</>;
}

function Findings({ category, label }: { category?: LighthouseCategory; label: string }) {
  const findings = category?.audits ?? [];
  if (!findings.length) return <div className="audit-empty"><strong>No findings supplied</strong><p>This report did not include additional diagnostics for this category. No score or finding has been inferred.</p></div>;
  return <div className="findings-list"><h4>{label} <span>{findings.length}</span></h4>{findings.map((finding) => <article className={`finding ${finding.score === null ? '' : finding.score >= 0.9 ? 'finding-pass' : 'finding-fail'}`} key={finding.id}><div className="finding-head"><strong>{finding.title}</strong><span>{finding.displayValue || (finding.score === null ? 'Informational' : finding.score === 1 ? 'Passed' : finding.score === 0 ? 'Failed' : `${Math.round(finding.score * 100)}%`)}</span></div>{finding.description && <p><ReportText text={finding.description}/></p>}{finding.explanation && <p className="finding-explanation"><ReportText text={finding.explanation}/></p>}{(finding.savingsMs !== null || finding.savingsBytes !== null) && <small className="savings">Estimated savings{finding.savingsMs !== null ? ` · ${(finding.savingsMs / 1000).toFixed(1)} s` : ''}{finding.savingsBytes !== null ? ` · ${(finding.savingsBytes / 1024).toFixed(0)} KB` : ''}</small>}</article>)}</div>;
}

function Crux({ experience, label }: { experience: any | null; label: string }) {
  const metrics = experience?.metrics;
  return <div className="crux-card"><div className="crux-title"><strong>{label}</strong><span>{experience?.overall_category || 'Unavailable'}</span></div>{!metrics ? <p>CrUX field data is unavailable for {label.toLowerCase()} in this API response. This is not an error and no field measurements are fabricated.</p> : <><p>Field data for <code>{experience.id || label}</code> · category: {experience.overall_category || 'not supplied'}</p><div className="crux-metrics">{Object.entries(metrics).map(([key, metric]: [string, any]) => <div key={key}><span>{key.replaceAll('_', ' ')}</span><strong>{metric.percentile ?? '—'} {key.includes('CUMULATIVE_LAYOUT_SHIFT_SCORE') ? '' : 'ms'}</strong><small>{metric.category || 'category not supplied'}</small></div>)}</div></>}</div>;
}

function TechnicalChecks({ checks, hasLighthouse }: { checks: AuditReport['technical']; hasLighthouse: boolean }) {
  const inspection = checks.inspection.data;
  const ssl = checks.ssl.data;
  const dns = checks.dns.data;
  const headers = inspection?.headers;
  const metadata = inspection ? { title: inspection.title, description: inspection.description, canonical: inspection.canonical, openGraph: inspection.openGraph, twitter: inspection.twitter } : null;
  return <section className="report-section panel technical-section" id="technical-checks"><div className="report-section-head"><div><div className="kicker">SHIPKIT TECHNICAL CHECKS</div><h3>Technical details</h3><p>Separate bounded HTTP, TLS and DNS lookups. These results are not Lighthouse scores or CrUX field data.</p></div>{hasLighthouse && <a className="text-link" href="#performance">Back to report ↑</a>}</div>
    <div className="technical-grid">
      <TechnicalCard title="HTTP & redirects" error={checks.inspection.error} data={inspection}>{inspection && <><KeyValue label="Status" value={String(inspection.status ?? 'Not returned')}/><KeyValue label="Final URL" value={inspection.finalUrl}/><KeyValue label="Redirects" value={String(inspection.redirects?.length ?? 0)}/><div className="redirect-list">{(inspection.redirects ?? []).map((item: any, i: number) => <p key={i}>{item.status} · {item.url} → {item.location}</p>)}</div></>}</TechnicalCard>
      <TechnicalCard title="Security headers" error={checks.inspection.error} data={headers}>{headers && Object.entries(headers).map(([key, value]) => <KeyValue key={key} label={key} value={String(value || 'Not present')}/>)}</TechnicalCard>
      <TechnicalCard title="TLS certificate" error={checks.ssl.error} data={ssl}>{ssl && <><KeyValue label="Hostname" value={ssl.hostname}/><KeyValue label="Valid through" value={ssl.validTo}/><KeyValue label="Days remaining" value={String(ssl.daysRemaining)}/><KeyValue label="Authorized" value={String(ssl.authorized)}/></>}</TechnicalCard>
      <TechnicalCard title="DNS records" error={checks.dns.error} data={dns}>{dns && <><KeyValue label="Hostname" value={dns.hostname}/>{Object.entries(dns.recordsByType ?? {}).map(([type, entry]: [string, any]) => <KeyValue key={type} label={type} value={entry.records?.length ? entry.records.map((record: any) => typeof record === 'string' ? record : JSON.stringify(record)).join(', ') : entry.error || 'No records returned'}/>)}</>}</TechnicalCard>
      <TechnicalCard title="Metadata & share tags" error={checks.inspection.error} data={metadata}>{metadata && <><KeyValue label="Title" value={metadata.title}/><KeyValue label="Description" value={metadata.description}/><KeyValue label="Canonical" value={metadata.canonical}/><KeyValue label="Open Graph" value={metadata.openGraph?.['og:title'] || metadata.openGraph?.['og:description'] ? 'Present' : 'Not found'}/><KeyValue label="X / Twitter" value={metadata.twitter?.['twitter:card'] || metadata.twitter?.['twitter:title'] ? 'Present' : 'Not found'}/></>}</TechnicalCard>
      <TechnicalCard title="robots.txt & sitemap" error={checks.inspection.error} data={inspection}>{inspection && <><KeyValue label="robots.txt" value={inspection.robots?.available ? `Available · HTTP ${inspection.robots.status}` : inspection.robots?.error || 'Not available'}/><KeyValue label="Sitemap" value={inspection.sitemap?.available ? `Available · HTTP ${inspection.sitemap.status}` : inspection.sitemap?.error || 'Not available'}/></>}</TechnicalCard>
    </div>
    {[checks.inspection, checks.ssl, checks.dns].some((item) => item.error) && <p className="notice">Some technical checks could not complete independently. {hasLighthouse ? 'Lighthouse results remain genuine and separate.' : 'No Lighthouse metrics were requested.'}</p>}
  </section>;
}

function TechnicalCard({ title, error, data, children }: { title: string; error?: string; data: any; children: React.ReactNode }) {
  return <article className="technical-card"><h4>{title}</h4>{error ? <p className="technical-error">{error}</p> : data ? <div className="key-value-list">{children}</div> : <p>Not returned by this check.</p>}</article>;
}
function KeyValue({ label, value }: { label: string; value: string | undefined }) { return <div className="key-value"><span>{label}</span><strong>{value || 'Not present'}</strong></div>; }
