'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { Copy, Download, RotateCcw, Play, RefreshCw } from 'lucide-react';
import type { ToolDefinition, ToolField, ToolValues } from '@/lib/tools/types';
import { fieldsForTool, defaultsFor } from '@/lib/tools/forms';
import { executeTool } from '@/lib/tools/execute';
import { WebsiteAuditStudio } from '@/components/tools/website-audit-studio';
import { StudioWorkbench } from '@/components/tools/studio-workbench';

type WebhookEvent = {
  id: string;
  method: string;
  receivedAt: string;
  headers: Record<string, string>;
  body: string;
};

type WebhookSession = {
  id: string;
  path: string;
  expiresAt: number;
  expiresInSeconds: number;
  postExample: string;
};

function Field({ spec, value, onChange }: { spec: ToolField; value: string | boolean; onChange: (v: string | boolean) => void }) {
  if (spec.kind === 'checkbox') return <label className="field-check"><input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} /><span>{spec.label}</span></label>;
  if (spec.kind === 'select') return <label className="field-wrap"><span className="field-label">{spec.label}</span><select className="field-control" value={String(value)} onChange={(e) => onChange(e.target.value)}>{spec.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>;
  if (spec.kind === 'textarea') return <label className="field-wrap"><span className="field-label">{spec.label}</span><textarea className="editor" rows={spec.rows ?? 6} value={String(value)} placeholder={spec.placeholder} onChange={(e) => onChange(e.target.value)} />{spec.helper && <small className="notice">{spec.helper}</small>}</label>;
  return <label className="field-wrap"><span className="field-label">{spec.label}</span><input className="field-control" type={spec.kind === 'date' ? 'datetime-local' : spec.kind} value={String(value)} placeholder={spec.placeholder} onChange={(e) => onChange(e.target.value)} />{spec.helper && <small className="notice">{spec.helper}</small>}</label>;
}

export function ToolWorkbench({ tool }: { tool: ToolDefinition }) {
  if (tool.id === 'website-audit-studio') return <WebsiteAuditStudio />;
  if (tool.id === 'json-studio' || tool.id === 'encoding-studio' || tool.id === 'date-time-toolkit' || tool.id === 'docker-toolkit' || tool.id === 'seo-generator') return <StudioWorkbench tool={tool} />;
  return <SingleToolWorkbench tool={tool} />;
}

function SingleToolWorkbench({ tool }: { tool: ToolDefinition }) {
  const fields = useMemo(() => fieldsForTool(tool.id), [tool.id]);
  const [values, setValues] = useState<ToolValues>(() => defaultsFor(fields));
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [webhook, setWebhook] = useState<WebhookSession | null>(null);
  const [webhookEvents, setWebhookEvents] = useState<WebhookEvent[]>([]);
  const [webhookError, setWebhookError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const update = (name: string, value: string | boolean) => setValues((v) => ({ ...v, [name]: value }));

  const refreshWebhook = useCallback(async (id: string) => {
    setRefreshing(true);
    try {
      const response = await fetch(`/api/hooks?id=${encodeURIComponent(id)}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? `Refresh failed (${response.status}).`);
      setWebhookEvents(data.events as WebhookEvent[]);
      setWebhookError('');
    } catch (e) {
      setWebhookError(e instanceof Error ? e.message : 'Could not refresh events.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!webhook) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      if (!active) return;
      await refreshWebhook(webhook.id);
      if (active) timer = setTimeout(poll, 2000);
    };
    void poll();
    return () => { active = false; clearTimeout(timer); };
  }, [webhook, refreshWebhook]);

  async function run() {
    setBusy(true);
    setError('');
    setNotice('');
    setWebhookError('');
    try {
      const output = await executeTool(tool.id, values);
      if (tool.id === 'webhook-tester') {
        const session = JSON.parse(output) as WebhookSession;
        setWebhook(session);
        setWebhookEvents([]);
        setResult(session.postExample);
        setNotice('Temporary receiver is ready. Incoming requests appear here automatically.');
      } else {
        setWebhook(null);
        setWebhookEvents([]);
        setResult(output);
        setNotice(tool.processingMode === 'browser' ? 'Processed locally in your browser.' : 'Result returned by the tool.');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Check the input and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    const text = webhook ? webhook.postExample : result;
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setNotice(webhook ? 'Example request copied to clipboard.' : 'Copied to clipboard.');
  }

  function download() {
    if (!result) return;
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `shipkit-${tool.slug}.${webhook ? 'sh' : 'txt'}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function reset() {
    setValues(defaultsFor(fields));
    setWebhook(null);
    setWebhookEvents([]);
    setResult('');
    setError('');
    setWebhookError('');
    setNotice('');
  }

  return <>
    <div className="workspace">
      <section className="panel" aria-label={`${tool.name} input`}>
        <div className="panel-label"><span>Input</span><button className="text-button" type="button" onClick={reset}><RotateCcw size={14} /> Reset</button></div>
        <div className="field-stack">{fields.map((f) => <Field key={f.name} spec={f} value={values[f.name] ?? ''} onChange={(v) => update(f.name, v)} />)}</div>
        <div className="tool-actions"><button className="button" type="button" onClick={run} disabled={busy}><Play size={15} />{busy ? 'Working…' : tool.id === 'webhook-tester' ? 'Create receiver' : 'Run tool'}</button><button className="button-outline" type="button" onClick={reset}>Clear</button></div>
        {error && <div className="error" role="alert">{error}</div>}
        <p className="notice">{tool.privacyNote}</p>
      </section>
      <section className="panel" aria-label={`${tool.name} output`}>
        <div className="panel-label"><span>{webhook ? 'Live request monitor' : 'Output'}</span><div className="inline-actions">{webhook && <button className="icon-button" title="Refresh events" aria-label="Refresh events" onClick={() => void refreshWebhook(webhook.id)} disabled={refreshing}><RefreshCw size={15} /></button>}<button className="icon-button" title={webhook ? 'Copy example request' : 'Copy output'} aria-label={webhook ? 'Copy example request' : 'Copy output'} onClick={copy} disabled={!result}><Copy size={15} /></button><button className="icon-button" title={webhook ? 'Download example request' : 'Download output'} aria-label={webhook ? 'Download example request' : 'Download output'} onClick={download} disabled={!result}><Download size={15} /></button></div></div>
        {webhook ? <div className="output-box hook-monitor" aria-live="polite">
          <div className="hook-endpoint"><span className="field-label">Temporary receiver path</span><code>{webhook.path}</code><small>Expires {new Date(webhook.expiresAt).toISOString()} · best-effort, in-memory session</small></div>
          <div className="hook-example"><span className="field-label">Send a test request</span><pre>{webhook.postExample}</pre></div>
          <div className="hook-events-heading"><strong>Received requests ({webhookEvents.length})</strong><span>{refreshing ? 'Refreshing…' : 'Updates every 2 seconds'}</span></div>
          {webhookError && <div className="error" role="alert">{webhookError}</div>}
          {webhookEvents.length === 0 ? <p className="empty-output">Waiting for a request to arrive…</p> : <div className="hook-event-list">{[...webhookEvents].reverse().map((event) => <article className="hook-event" key={event.id}><div className="hook-event-heading"><strong>{event.method}</strong><time dateTime={event.receivedAt}>{new Date(event.receivedAt).toLocaleString()}</time></div><details><summary>Headers ({Object.keys(event.headers).length}) and body</summary><pre>{JSON.stringify({ headers: event.headers, body: event.body }, null, 2)}</pre></details></article>)}</div>}
        </div> : <div className="output-box" aria-live="polite">{result ? (tool.id === 'markdown-previewer' ? <div className="markdown-preview"><ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>{result}</ReactMarkdown></div> : result) : <span className="empty-output">Your result will appear here.</span>}</div>}
        {notice && <p className="notice" role="status">{notice}</p>}
      </section>
    </div>
  </>;
}
