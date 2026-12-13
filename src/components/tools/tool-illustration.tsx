import type { ToolId } from '@/lib/tools/types';

type VisualKind = 'data' | 'encode' | 'developer' | 'website' | 'api' | 'devops';
type ToolVisual = { kind: VisualKind; label: string; glyph: string; result: string };

const visuals: Record<ToolId, ToolVisual> = {
  'json-studio': { kind: 'data', label: 'JSON WORKSPACE', glyph: '{ }', result: 'Format · validate · convert' },
  'encoding-studio': { kind: 'encode', label: 'ENCODING WORKSPACE', glyph: '%', result: 'Text transformations' },
  'date-time-toolkit': { kind: 'developer', label: 'DATE & SCHEDULE', glyph: 'T', result: 'Timestamps · cron' },
  'website-audit-studio': { kind: 'website', label: 'WEBSITE AUDIT', glyph: '↗', result: 'Lighthouse + technical checks' },
  'docker-toolkit': { kind: 'devops', label: 'DOCKER WORKSPACE', glyph: '▤', result: 'Dockerfile · Compose' },
  'seo-generator': { kind: 'website', label: 'SEO GENERATOR', glyph: 'SEO', result: 'Robots · sitemap · metadata' },
  'json-formatter': { kind: 'data', label: 'STRUCTURE', glyph: '{ }', result: 'Readable JSON' },
  'json-validator': { kind: 'data', label: 'VALIDATION', glyph: '✓', result: 'Syntax verified' },
  'json-minifier': { kind: 'data', label: 'COMPACT', glyph: '[]', result: 'Whitespace removed' },
  'json-to-yaml': { kind: 'data', label: 'CONVERT', glyph: '{}', result: 'YAML output' },
  'yaml-to-json': { kind: 'data', label: 'CONVERT', glyph: 'Y:', result: 'JSON output' },
  'csv-to-json': { kind: 'data', label: 'ROWS → OBJECTS', glyph: '▦', result: 'Structured rows' },
  'base64-encoder-decoder': { kind: 'encode', label: 'ENCODE / DECODE', glyph: '64', result: 'Base64 text' },
  'url-encoder-decoder': { kind: 'encode', label: 'URL COMPONENT', glyph: '%', result: 'Safe characters' },
  'jwt-decoder': { kind: 'encode', label: 'TOKEN SEGMENTS', glyph: 'JWT', result: 'Claims decoded' },
  'hash-generator': { kind: 'encode', label: 'WEB CRYPTO', glyph: '#', result: 'SHA digest' },
  'uuid-generator': { kind: 'encode', label: 'RANDOM IDENTIFIER', glyph: 'ID', result: 'UUID v4' },
  'html-entity-encoder-decoder': { kind: 'encode', label: 'HTML ENTITIES', glyph: '&lt;', result: 'Escaped text' },
  'regex-tester': { kind: 'developer', label: 'PATTERN MATCH', glyph: '/…/', result: 'Match groups' },
  'cron-expression-parser': { kind: 'developer', label: 'SCHEDULE FIELDS', glyph: '*/', result: 'Next run pattern' },
  'timestamp-converter': { kind: 'developer', label: 'EPOCH → DATE', glyph: 'T', result: 'Readable time' },
  'unix-time-converter': { kind: 'developer', label: 'DATE → EPOCH', glyph: 'ms', result: 'Unix seconds' },
  'color-converter': { kind: 'developer', label: 'COLOR SPACE', glyph: 'RGB', result: 'HEX · HSL · RGB' },
  'text-diff-checker': { kind: 'developer', label: 'SIDE BY SIDE', glyph: '±', result: 'Changed lines' },
  'markdown-previewer': { kind: 'developer', label: 'SOURCE → PREVIEW', glyph: 'MD', result: 'Rendered document' },
  'website-inspector': { kind: 'website', label: 'PUBLIC PAGE', glyph: '↗', result: 'Page report' },
  'http-header-checker': { kind: 'website', label: 'RESPONSE HEADERS', glyph: 'H', result: 'Header values' },
  'ssl-certificate-checker': { kind: 'website', label: 'TLS CERTIFICATE', glyph: 'TLS', result: 'Certificate status' },
  'dns-lookup': { kind: 'website', label: 'DNS RECORDS', glyph: 'DNS', result: 'Resolved records' },
  'redirect-checker': { kind: 'website', label: 'REDIRECT PATH', glyph: '301', result: 'Final destination' },
  'open-graph-preview': { kind: 'website', label: 'SHARE PREVIEW', glyph: 'OG', result: 'Social card' },
  'robots-txt-generator': { kind: 'website', label: 'CRAWLER RULES', glyph: '/*', result: 'robots.txt' },
  'http-request-builder': { kind: 'api', label: 'HTTP REQUEST', glyph: 'GET', result: 'Response details' },
  'curl-converter': { kind: 'api', label: 'COMMAND LINE', glyph: '$', result: 'Request settings' },
  'webhook-tester': { kind: 'api', label: 'INCOMING EVENTS', glyph: 'POST', result: 'Request stream' },
  'json-schema-validator': { kind: 'api', label: 'SCHEMA CHECK', glyph: '✓', result: 'Document result' },
  'dockerfile-generator': { kind: 'devops', label: 'IMAGE LAYERS', glyph: '▤', result: 'Dockerfile' },
  'docker-compose-generator': { kind: 'devops', label: 'SERVICE MAP', glyph: '◎', result: 'Compose services' },
  'gitignore-generator': { kind: 'devops', label: 'FILTER RULES', glyph: '−', result: '.gitignore' },
  'env-formatter': { kind: 'devops', label: 'ENVIRONMENT', glyph: '= ', result: 'Formatted values' },
  'nginx-config-generator': { kind: 'devops', label: 'ROUTE TRAFFIC', glyph: '→', result: 'Nginx config' },
};

const seedFor = (value: string) => [...value].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);

export function ToolIllustration({ toolId, className = '' }: { toolId: ToolId; className?: string }) {
  const visual = visuals[toolId];
  const seed = seedFor(toolId);
  const color = visual.kind === 'encode' ? 'var(--art-violet)' : visual.kind === 'website' ? 'var(--art-teal)' : visual.kind === 'api' ? 'var(--art-orange)' : visual.kind === 'devops' ? 'var(--art-green)' : 'var(--accent)';
  const widths = Array.from({ length: 4 }, (_, index) => 35 + ((seed + index * 31) % 43));
  return <svg className={`tool-illustration ${className}`} viewBox="0 0 320 172" role="img" aria-label={`${visual.label}: ${visual.result}`} xmlns="http://www.w3.org/2000/svg">
    <rect className="art-backdrop" x="1" y="1" width="318" height="170" rx="13" />
    <path d="M14 139H306" stroke="var(--line)" strokeDasharray="3 6" />
    <circle cx="266" cy="44" r="26" fill={color} opacity=".09" />
    <rect className="art-window" x="19" y="22" width="189" height="118" rx="9" />
    <path d="M19 47h189" stroke="var(--line)" />
    <circle cx="34" cy="34" r="3" fill="var(--art-red)" /><circle cx="45" cy="34" r="3" fill="var(--art-yellow)" /><circle cx="56" cy="34" r="3" fill="var(--art-green)" />
    <text className="art-micro" x="72" y="37">{visual.label}</text>
    {visual.kind === 'data' || visual.kind === 'devops' || visual.kind === 'api' ? <g>
      {widths.map((width, index) => <g key={index}><circle cx="39" cy={64 + index * 16} r="2.4" fill={index === 1 ? color : 'var(--line-strong)'} /><rect x="49" y={61 + index * 16} width={width} height="5" rx="2.5" fill={index === 1 ? color : 'var(--art-bar)'} opacity={index === 1 ? .75 : 1} /><rect x={58 + width} y={61 + index * 16} width={Math.max(10, 104 - width)} height="5" rx="2.5" fill="var(--art-bar-soft)" /></g>)}
    </g> : visual.kind === 'encode' ? <g>
      <rect x="35" y="61" width="145" height="21" rx="4" fill="var(--art-bar-soft)" />
      <rect x="35" y="61" width="48" height="21" rx="4" fill={color} opacity=".75" />
      <path d="M92 88v14m-7-7 7 7 7-7" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {[0,1,2,3,4,5].map((n) => <rect key={n} x={35 + n * 23} y="110" width="17" height="13" rx="3" fill={n % 2 ? 'var(--art-bar-soft)' : color} opacity={n % 2 ? 1 : .65} />)}
    </g> : visual.kind === 'website' ? <g>
      <rect x="34" y="59" width="155" height="16" rx="4" fill="var(--art-bar-soft)" />
      <rect x="43" y="64" width="91" height="5" rx="2.5" fill="var(--art-bar)" />
      {[0,1,2].map((n) => <g key={n}><rect x="35" y={84 + n * 15} width="144" height="10" rx="3" fill="var(--art-surface)" stroke="var(--line)" /><circle cx="44" cy={89 + n * 15} r="2.5" fill={n === 1 ? 'var(--art-yellow)' : 'var(--art-green)'} /><rect x="52" y={87 + n * 15} width={64 + n * 13} height="4" rx="2" fill="var(--art-bar)" /></g>)}
    </g> : <g>
      <path d="M38 67h142M38 94h142M38 121h142" stroke="var(--line)" />
      {[0,1,2].map((n) => <g key={n}><circle cx={48 + n * 52} cy="94" r="7" fill="var(--art-surface)" stroke={color} strokeWidth="2" /><path d={`M${55+n*52} 94h38`} stroke={color} strokeWidth="1.5" strokeDasharray="3 3" /></g>)}
      <circle cx="174" cy="94" r="8" fill={color} opacity=".2" />
    </g>}
    <path d="M214 82h25m-8-8 8 8-8 8" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <rect className="art-result" x="246" y="60" width="57" height="53" rx="8" />
    <text className="art-glyph" x="274.5" y="83" textAnchor="middle" fill={color}>{visual.glyph}</text>
    <path d="M259 95h31" stroke="var(--line-strong)" strokeWidth="3" strokeLinecap="round" />
    <text className="art-footer" x="20" y="158">{visual.result.toUpperCase()}</text>
    <circle cx="299" cy="151" r="3" fill={color} />
  </svg>;
}

export function HeroIllustration() {
  return <svg className="hero-illustration" viewBox="0 0 560 340" role="img" aria-label="ShipKit transforms code, data, and requests into clear results">
    <rect className="hero-art-bg" x="1" y="1" width="558" height="338" rx="24" />
    <circle cx="440" cy="76" r="78" fill="var(--accent)" opacity=".055" /><circle cx="128" cy="282" r="52" fill="var(--art-teal)" opacity=".09" />
    <rect className="hero-art-window" x="38" y="42" width="285" height="248" rx="16" />
    <path d="M38 83h285" stroke="var(--line)" /><circle cx="62" cy="63" r="4" fill="var(--art-red)"/><circle cx="76" cy="63" r="4" fill="var(--art-yellow)"/><circle cx="90" cy="63" r="4" fill="var(--art-green)"/>
    <text className="hero-art-label" x="111" y="67">A SMALL, USEFUL TRANSFORM</text>
    <text className="hero-art-code" x="62" y="116">{`{`}</text><rect x="86" y="104" width="131" height="8" rx="4" fill="var(--art-blue)"/><rect x="87" y="124" width="91" height="7" rx="3.5" fill="var(--art-bar)"/><rect x="104" y="143" width="155" height="7" rx="3.5" fill="var(--art-bar-soft)"/><rect x="104" y="162" width="116" height="7" rx="3.5" fill="var(--art-bar)"/><rect x="104" y="181" width="135" height="7" rx="3.5" fill="var(--art-bar-soft)"/><text className="hero-art-code" x="62" y="216">{`}`}</text>
    <rect className="hero-art-tag" x="62" y="241" width="86" height="25" rx="12.5"/><text className="hero-art-tag-text" x="105" y="258" textAnchor="middle">ON DEVICE</text>
    <path d="M339 164h71m-12-12 12 12-12 12" stroke="var(--accent)" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <rect className="hero-art-result" x="427" y="108" width="92" height="116" rx="16"/><circle cx="473" cy="146" r="18" fill="var(--accent-soft)"/><path d="m465 146 6 6 11-13" stroke="var(--accent)" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/><rect x="445" y="180" width="56" height="6" rx="3" fill="var(--art-bar)"/><rect x="453" y="194" width="40" height="5" rx="2.5" fill="var(--art-bar-soft)"/>
    <rect className="hero-art-note" x="351" y="253" width="170" height="48" rx="10"/><circle cx="371" cy="277" r="6" fill="var(--art-green)"/><text className="hero-art-note-text" x="386" y="281">INPUT STAYS PRIVATE</text>
  </svg>;
}
