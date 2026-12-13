import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { categories, tools } from '@/lib/tools/registry';
import { ToolIllustration } from '@/components/tools/tool-illustration';
export const metadata: Metadata = { title: 'Developer Tools Directory', description: 'Browse free, privacy-first utilities for JSON, encoding, development, SEO, APIs and DevOps.' };
export default async function ToolsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const params = await searchParams;
  const q = (params.q ?? '').toLowerCase().trim();
  const filtered = tools.filter(t => (!params.category || t.category === params.category) && (!q || [t.name, t.description, t.category, ...t.keywords, ...t.aliases].join(' ').toLowerCase().includes(q)));
  return <main className="page-main"><div className="container"><header className="list-page-title directory-title"><div><div className="eyebrow">THE SHIPKIT INDEX · {tools.length} UTILITIES</div><h1>Find the right tool for the task.</h1><p>Each utility has its own small workspace. Browser tools process locally; network tools are labelled and bounded.</p></div><div className="directory-stamp"><strong>{String(tools.length).padStart(2,'0')}</strong><span>tools<br/>and growing</span></div></header>
    <form className="directory-search" role="search"><label className="sr-only" htmlFor="tool-search">Search developer tools</label><input id="tool-search" className="search-input" type="search" name="q" defaultValue={params.q} placeholder="Search a tool, task or keyword"/><button className="button" type="submit"><span>Search</span><ArrowRight size={15}/></button></form>
    <nav className="category-filter" aria-label="Filter by category"><Link className="chip" href="/tools">All {tools.length}</Link>{categories.map(c=><Link className="chip" href={`/tools?category=${c.id}`} key={c.id}>{c.shortName}</Link>)}</nav>
    {filtered.length ? <div className="tool-grid tool-grid-visual">{filtered.map((t,i)=><Link className="tool-card tool-card-visual" href={`/tools/${t.slug}`} key={t.id}><ToolIllustration toolId={t.id}/><div className="tool-card-copy"><div className="tool-card-meta"><span className="tool-badge">{t.processingMode==='browser'?'Runs locally':t.processingMode==='ephemeral'?'Temporary': 'Network tool'}</span><span className="tool-number">{String(i+1).padStart(2,'0')}</span></div><h2>{t.name}</h2><p>{t.description}</p><span className="tool-card-open">Open tool <ArrowRight size={14}/></span></div></Link>)}</div> : <div className="panel no-results"><h2>No matching tools yet.</h2><p>Try another search term or remove the selected category.</p><Link className="button-outline" href="/tools">Clear filters</Link></div>}
  </div></main>;
}
