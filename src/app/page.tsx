import Link from 'next/link';
import { ArrowRight, LockKeyhole, ShieldCheck, Zap, Code2, Gauge, Search } from 'lucide-react';
import { categories, tools, toolsInCategory } from '@/lib/tools/registry';
import { ToolIllustration } from '@/components/tools/tool-illustration';

const popularIds = ['json-studio', 'jwt-decoder', 'regex-tester', 'http-request-builder', 'text-diff-checker', 'docker-toolkit'] as const;
const popularTools = popularIds.map((id) => tools.find((tool) => tool.id === id)).filter((tool): tool is NonNullable<typeof tool> => Boolean(tool));
const sampleScores = [
  { label: 'Performance', score: '92' },
  { label: 'Accessibility', score: '78' },
  { label: 'Best Practices', score: '96' },
  { label: 'SEO', score: '100' },
];

export default function Home() {
  return <main>
    <section className="hero audit-hero"><div className="container hero-grid">
      <div className="hero-copy"><div className="eyebrow">THE DEVELOPER WORKSPACE · FREE · NO SIGNUP</div><h1>Audit your website.<br/><span>Find what’s broken.</span><br/>Ship better.</h1><p>Run comprehensive website audits, debug code, inspect APIs, and prepare deployment configs in one privacy-conscious developer workspace.</p>
        <form className="hero-search audit-hero-form" action="/tools/website-audit-studio" method="get"><label className="sr-only" htmlFor="home-audit-url">Website URL to audit</label><input id="home-audit-url" className="search-input" name="url" type="text" inputMode="url" placeholder="https://your-website.com" required/><label className="sr-only" htmlFor="home-audit-strategy">Audit device</label><select id="home-audit-strategy" name="strategy" aria-label="Audit device"><option value="mobile">Mobile</option><option value="desktop">Desktop</option></select><button className="button" type="submit">Run Audit <ArrowRight size={16}/></button></form>
        <div className="hero-actions"><span className="hero-note"><LockKeyhole size={14}/> No account required · Public sites only</span><Link className="text-link" href="/tools">Search all developer tools <Search size={14}/></Link></div>
      </div><div className="hero-art-wrap audit-hero-art"><ToolIllustration toolId="website-audit-studio"/><div className="art-caption"><span>LIGHTHOUSE LAB DATA</span><span>TECHNICAL CHECKS</span></div></div>
    </div></section>

    <section className="section audit-preview-section"><div className="container"><div className="audit-preview panel"><div className="audit-preview-copy"><div className="kicker">FLAGSHIP WORKFLOW · WEBSITE AUDIT STUDIO</div><h2>One URL. A report you can act on.</h2><p>Actual Lighthouse scores, diagnostics and opportunities—plus separate checks for headers, TLS, DNS, redirects and page metadata. CrUX field data appears only when Google provides it.</p><Link className="text-link" href="/tools/website-audit-studio">Explore Website Audit Studio <ArrowRight size={14}/></Link></div><div className="sample-report"><div className="sample-label"><Gauge size={15}/> Illustrative sample layout <span>not live audit data</span></div><div className="sample-score-grid">{sampleScores.map((item) => <div className="sample-score" key={item.label}><strong>{item.score}</strong><span>{item.label}</span></div>)}</div><div className="sample-metrics"><span>FCP <b>1.2 s</b></span><span>LCP <b>2.1 s</b></span><span>TBT <b>80 ms</b></span><span>CLS <b>0.03</b></span></div><p>Example numbers demonstrate the report layout only.</p></div></div></div></section>

    <section className="section"><div className="container"><div className="section-head"><div><div className="kicker">POPULAR DEVELOPER TOOLS</div><h2>Small workflows. Clear outcomes.</h2><p>Pick a common task and get straight to work.</p></div><Link className="text-link" href="/tools">Browse all {tools.length} tools <ArrowRight size={14}/></Link></div><div className="tool-grid tool-grid-visual">{popularTools.map((tool) => <Link className="tool-card tool-card-visual" href={`/tools/${tool.slug}`} key={tool.id}><ToolIllustration toolId={tool.id}/><div className="tool-card-copy"><span className="tool-badge">{tool.processingMode === 'browser' ? 'Runs locally' : 'Developer workflow'}</span><h3>{tool.name}</h3><p>{tool.description}</p><span className="tool-card-open">Open workspace <ArrowRight size={14}/></span></div></Link>)}</div></div></section>

    <section className="section category-section" id="collections"><div className="container"><div className="section-head"><div><div className="kicker">FIVE WORKSPACES, ONE TOOLBOX</div><h2>Choose the kind of work</h2><p>Related operations are grouped into clear workflows instead of scattered across a long list.</p></div><Link className="text-link" href="/tools">All tools <ArrowRight size={14}/></Link></div><div className="category-grid">{categories.map((category) => { const first = toolsInCategory(category.id)[0]; return <Link className="category-card category-card-visual" href={`/categories/${category.slug}`} key={category.id}><ToolIllustration toolId={first.id}/><div className="category-card-copy"><div className="kicker">{String(toolsInCategory(category.id).length).padStart(2, '0')} WORKFLOWS</div><h3>{category.name}</h3><p>{category.description}</p><span className="text-link">Explore collection <ArrowRight size={13}/></span></div></Link>; })}</div></div></section>

    <section className="section"><div className="container"><div className="promise-band"><div><div className="kicker">USEFUL WITHOUT THE CATCH</div><h2>Developer workflows, not a random tool directory.</h2></div><div className="why-grid"><div className="why-card"><LockKeyhole size={18}/><strong>Privacy-first</strong><p>Browser tools keep input on your device; network calls are explicit.</p></div><div className="why-card"><Zap size={18}/><strong>Fast to use</strong><p>Grouped tools keep related jobs in one focused workspace.</p></div><div className="why-card"><Code2 size={18}/><strong>Free, no account</strong><p>Open the tool and work. No signup required.</p></div><div className="why-card"><ShieldCheck size={18}/><strong>Honest results</strong><p>Scores come from Lighthouse, never from approximations.</p></div></div></div></div></section>
  </main>;
}
