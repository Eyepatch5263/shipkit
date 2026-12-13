'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Clipboard, Download, Play, RotateCcw } from 'lucide-react';
import type { ToolId, ToolValues } from '@/lib/tools/types';
import { formatJson, jsonToYaml, minifyJson, validateJson, yamlToJson } from '@/lib/tools/processors/data';
import { encodingOperation } from '@/lib/tools/processors/encoding';
import { convertTimestamp, dateToUnix, parseCron } from '@/lib/tools/processors/developer';
import { devopsOperation } from '@/lib/tools/processors/devops';
import type { ToolDefinition } from '@/lib/tools/types';

type Mode = { id: string; label: string };
const modes: Record<string, Mode[]> = {
  'json-studio': [{ id: 'format', label: 'Format' }, { id: 'validate', label: 'Validate' }, { id: 'minify', label: 'Minify' }, { id: 'json-to-yaml', label: 'JSON → YAML' }, { id: 'yaml-to-json', label: 'YAML → JSON' }],
  'encoding-studio': [{ id: 'base64', label: 'Base64' }, { id: 'url', label: 'URL' }, { id: 'html', label: 'HTML entities' }],
  'date-time-toolkit': [{ id: 'timestamp', label: 'Timestamp → date' }, { id: 'unix', label: 'Date → Unix' }, { id: 'cron', label: 'Cron parser' }],
  'docker-toolkit': [{ id: 'dockerfile', label: 'Dockerfile' }, { id: 'compose', label: 'Compose' }],
  'seo-generator': [{ id: 'robots', label: 'robots.txt' }, { id: 'sitemap', label: 'Sitemap' }, { id: 'meta', label: 'Meta tags' }],
};
const initialMode: Record<string, string> = { 'json-studio': 'format', 'encoding-studio': 'base64', 'date-time-toolkit': 'timestamp', 'docker-toolkit': 'dockerfile', 'seo-generator': 'robots' };
const samples: Record<string, string> = {
  'json-studio:format': '{\n  "app": "ShipKit",\n  "ready": true\n}',
  'json-studio:validate': '{ "ready": true }',
  'json-studio:minify': '{\n  "app": "ShipKit"\n}',
  'json-studio:json-to-yaml': '{\n  "app": "ShipKit",\n  "ready": true\n}',
  'json-studio:yaml-to-json': 'app: ShipKit\nready: true',
  'encoding-studio:base64': 'ShipKit — build and ship',
  'encoding-studio:url': 'ship it / safely? a=b&c=d',
  'encoding-studio:html': '<div>Ship & kit</div>',
  'date-time-toolkit:timestamp': '1700000000',
  'date-time-toolkit:unix': '2026-12-13T12:00',
  'date-time-toolkit:cron': '*/15 9-17 * * 1-5',
  'docker-toolkit:compose': 'app, postgres',
  'seo-generator:robots': 'Disallow: /admin/\nAllow: /admin/help',
  'seo-generator:sitemap': 'https://example.com/\nhttps://example.com/docs',
  'seo-generator:meta': 'https://example.com',
};
function htmlEscape(value: string) { return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function safeUrl(value: string, label: string) { const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`); if (!['http:', 'https:'].includes(url.protocol)) throw new Error(`${label} must use HTTP or HTTPS.`); return url.toString(); }

export function StudioWorkbench({ tool }: { tool: ToolDefinition }) {
  const options = modes[tool.id] ?? [];
  const [mode, setMode] = useState(initialMode[tool.id] ?? options[0]?.id ?? '');
  const [input, setInput] = useState(samples[`${tool.id}:${initialMode[tool.id]}`] ?? '');
  const [secondary, setSecondary] = useState('');
  const [option, setOption] = useState('');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('mode');
    if (requested && options.some((item) => item.id === requested)) {
      setMode(requested);
      setInput(samples[`${tool.id}:${requested}`] ?? '');
    }
  }, [tool.id]);

  function chooseMode(next: string) { setMode(next); setInput(samples[`${tool.id}:${next}`] ?? ''); setSecondary(''); setResult(''); setError(''); setNotice(''); setOption(''); }

  async function run(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      let output = '';
      if (tool.id === 'json-studio') {
        if (mode === 'format') output = formatJson(input, option === '4' ? 4 : option === 'tab' ? 'tab' : 2);
        else if (mode === 'validate') output = validateJson(input);
        else if (mode === 'minify') output = minifyJson(input);
        else if (mode === 'json-to-yaml') output = jsonToYaml(input);
        else output = yamlToJson(input, option === '4' ? 4 : 2);
      } else if (tool.id === 'encoding-studio') {
        const id: ToolId = mode === 'base64' ? 'base64-encoder-decoder' : mode === 'url' ? 'url-encoder-decoder' : 'html-entity-encoder-decoder';
        output = await encodingOperation(id, { input, action: option || 'encode' });
      } else if (tool.id === 'date-time-toolkit') {
        const id: ToolId = mode === 'timestamp' ? 'timestamp-converter' : mode === 'unix' ? 'unix-time-converter' : 'cron-expression-parser';
        output = mode === 'timestamp' ? convertTimestamp(input, secondary || 'UTC') : mode === 'unix' ? dateToUnix(input) : parseCron(input);
      } else if (tool.id === 'docker-toolkit') {
        const id: ToolId = mode === 'dockerfile' ? 'dockerfile-generator' : 'docker-compose-generator';
        output = mode === 'dockerfile' ? devopsOperation(id, { preset: option || 'node' }) : devopsOperation(id, { services: input, port: secondary || '3000' });
      } else if (tool.id === 'seo-generator') {
        output = createSeoOutput(mode, input, secondary, option);
      }
      setResult(output); setNotice('Generated locally in your browser.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Check the input and try again.'); }
    finally { setBusy(false); }
  }

  async function copy() { if (!result) return; await navigator.clipboard.writeText(result); setNotice('Copied to clipboard.'); }
  function download() { if (!result) return; const blob = new Blob([result], { type: 'text/plain;charset=utf-8' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `shipkit-${tool.id}-${mode}.${tool.id === 'seo-generator' && mode === 'sitemap' ? 'xml' : tool.id === 'seo-generator' && mode === 'robots' ? 'txt' : 'txt'}`; link.click(); window.setTimeout(() => URL.revokeObjectURL(link.href), 1000); }
  function reset() { setInput(samples[`${tool.id}:${mode}`] ?? ''); setSecondary(''); setOption(''); setResult(''); setError(''); setNotice(''); }

  return <section className="studio-workspace" aria-label={tool.name}>
    <div className="studio-tabs" role="tablist" aria-label={`${tool.name} modes`}>{options.map((item) => <button key={item.id} className={mode === item.id ? 'studio-tab active' : 'studio-tab'} type="button" role="tab" aria-selected={mode === item.id} onClick={() => chooseMode(item.id)}>{item.label}</button>)}</div>
    <form className="workspace" onSubmit={run}>
      <section className="panel" aria-label={`${tool.name} input`}>
        <div className="panel-label"><span>{inputLabel(tool.id, mode)}</span><button className="text-button" type="button" onClick={reset}><RotateCcw size={14}/>Reset</button></div>
        {renderControls(tool.id, mode, input, setInput, secondary, setSecondary, option, setOption)}
        <div className="tool-actions"><button className="button" type="submit" disabled={busy}><Play size={15}/>{busy ? 'Working…' : 'Run'}</button><button className="button-outline" type="button" onClick={reset}>Clear</button></div>
        {error && <div className="error" role="alert">{error}</div>}
        <p className="notice">{tool.privacyNote}</p>
      </section>
      <section className="panel" aria-label={`${tool.name} output`}>
        <div className="panel-label"><span>Output</span><div className="inline-actions"><button className="icon-button" title="Copy output" aria-label="Copy output" type="button" disabled={!result} onClick={() => void copy()}><Clipboard size={15}/></button><button className="icon-button" title="Download output" aria-label="Download output" type="button" disabled={!result} onClick={download}><Download size={15}/></button></div></div>
        <pre className="output-box studio-output" aria-live="polite">{result || <span className="empty-output">Your result will appear here.</span>}</pre>
        {notice && <p className="notice" role="status">{notice}</p>}
      </section>
    </form>
  </section>;
}

function inputLabel(toolId: string, mode: string) {
  if (toolId === 'json-studio') return mode === 'yaml-to-json' ? 'YAML input' : 'JSON input';
  if (toolId === 'encoding-studio') return mode === 'url' ? 'URL component' : mode === 'html' ? 'Text or HTML entities' : 'Text or Base64';
  if (toolId === 'date-time-toolkit') return mode === 'timestamp' ? 'Unix timestamp' : mode === 'unix' ? 'Date and time' : 'Five-field cron expression';
  if (toolId === 'docker-toolkit') return mode === 'compose' ? 'Services (comma-separated)' : 'Dockerfile preset';
  return mode === 'robots' ? 'Crawler rules' : mode === 'sitemap' ? 'Page URLs (one per line)' : 'Page metadata';
}
function renderControls(toolId: string, mode: string, input: string, setInput: (value: string) => void, secondary: string, setSecondary: (value: string) => void, option: string, setOption: (value: string) => void) {
  if (toolId === 'json-studio' && mode === 'format' || toolId === 'json-studio' && mode === 'yaml-to-json') return <><textarea className="editor studio-editor" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false}/><label className="field-wrap"><span className="field-label">Indentation</span><select className="field-control" value={option || '2'} onChange={(e) => setOption(e.target.value)}><option value="2">2 spaces</option><option value="4">4 spaces</option><option value="tab">Tab</option></select></label></>;
  if (toolId === 'json-studio') return <textarea className="editor studio-editor" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false}/>;
  if (toolId === 'encoding-studio') return <><textarea className="editor studio-editor" value={input} onChange={(e) => setInput(e.target.value)}/><label className="field-wrap"><span className="field-label">Action</span><select className="field-control" value={option || 'encode'} onChange={(e) => setOption(e.target.value)}><option value="encode">Encode</option><option value="decode">Decode</option></select></label></>;
  if (toolId === 'date-time-toolkit') return <><input className="field-control" type={mode === 'unix' ? 'datetime-local' : 'text'} value={input} onChange={(e) => setInput(e.target.value)} placeholder={mode === 'cron' ? '*/15 9-17 * * 1-5' : ''}/>{mode === 'timestamp' && <label className="field-wrap"><span className="field-label">IANA timezone</span><input className="field-control" value={secondary || 'UTC'} onChange={(e) => setSecondary(e.target.value)} placeholder="UTC"/></label>}</>;
  if (toolId === 'docker-toolkit') return mode === 'dockerfile' ? <label className="field-wrap"><span className="field-label">Application preset</span><select className="field-control" value={option || 'node'} onChange={(e) => setOption(e.target.value)}><option value="node">Node.js production (npm)</option><option value="python">Python production</option><option value="static">Static site (Nginx)</option></select></label> : <><textarea className="editor studio-editor" value={input} onChange={(e) => setInput(e.target.value)} /><label className="field-wrap"><span className="field-label">Application host port</span><input className="field-control" type="number" min="1" max="65535" value={secondary || '3000'} onChange={(e) => setSecondary(e.target.value)}/></label><small className="notice">Supported services: app, postgres, redis, nginx.</small></>;
  if (mode === 'robots') return <><textarea className="editor studio-editor" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Disallow: /private/"/><label className="field-wrap"><span className="field-label">User-agent</span><input className="field-control" value={secondary || '*'} onChange={(e) => setSecondary(e.target.value)} placeholder="*"/></label><label className="field-wrap"><span className="field-label">Sitemap URL (optional)</span><input className="field-control" value={option} onChange={(e) => setOption(e.target.value)} placeholder="https://example.com/sitemap.xml"/></label></>;
  if (mode === 'sitemap') return <><textarea className="editor studio-editor" value={input} onChange={(e) => setInput(e.target.value)} placeholder="One public page URL per line"/><small className="notice">Only the URLs you provide are included. This tool does not crawl your site.</small></>;
  return <><input className="field-control" value={input} onChange={(e) => setInput(e.target.value)} placeholder="https://example.com/page"/><label className="field-wrap"><span className="field-label">Page title</span><input className="field-control" value={secondary} onChange={(e) => setSecondary(e.target.value)} placeholder="A concise, descriptive title"/></label><label className="field-wrap"><span className="field-label">Meta description</span><textarea className="editor" rows={3} value={option} onChange={(e) => setOption(e.target.value)} placeholder="A useful description of this page"/></label></>;
}
function createSeoOutput(mode: string, input: string, secondary: string, option: string) {
  if (mode === 'robots') { const agent = (secondary || '*').trim(); if (!/^[A-Za-z0-9*_-]{1,80}$/.test(agent)) throw new Error('Enter a simple user-agent name.'); const lines = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean); if (lines.some((line) => !/^(Allow|Disallow|Crawl-delay):\s*\S/i.test(line))) throw new Error('Use one Allow, Disallow or Crawl-delay directive per line.'); const sitemap = option.trim() ? `\nSitemap: ${safeUrl(option.trim(), 'Sitemap URL')}` : ''; return `User-agent: ${agent}\n${lines.join('\n')}${sitemap}\n`; }
  if (mode === 'sitemap') { const urls = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean); if (!urls.length) throw new Error('Enter at least one public page URL.'); if (urls.length > 500) throw new Error('A sitemap can include up to 500 URLs in this starter generator.'); const canonical = urls.map((url) => safeUrl(url, 'Page URL')); return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${canonical.map((url) => `  <url><loc>${htmlEscape(url)}</loc></url>`).join('\n')}\n</urlset>\n`; }
  const pageUrl = safeUrl(input.trim(), 'Page URL'); const title = secondary.trim(); const description = option.trim(); if (!title) throw new Error('Enter a page title.'); if (!description) throw new Error('Enter a meta description.'); return `<!-- Add these tags to the page <head>; review title and description length. -->\n<title>${htmlEscape(title)}</title>\n<meta name="description" content="${htmlEscape(description)}">\n<link rel="canonical" href="${htmlEscape(pageUrl)}">\n<meta property="og:title" content="${htmlEscape(title)}">\n<meta property="og:description" content="${htmlEscape(description)}">\n<meta property="og:url" content="${htmlEscape(pageUrl)}">\n<meta name="twitter:card" content="summary">\n<meta name="twitter:title" content="${htmlEscape(title)}">\n<meta name="twitter:description" content="${htmlEscape(description)}">\n`;
}
