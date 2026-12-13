import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { categoryById, toolBySlug, tools } from '@/lib/tools/registry';
import { ToolWorkbench } from '@/components/tools/tool-workbench';
import { ToolIllustration } from '@/components/tools/tool-illustration';
export function generateStaticParams() { return tools.map(tool => ({ slug: tool.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const tool = toolBySlug.get(slug); if (!tool) return { title: 'Tool moved or not found', robots: { index: false, follow: true } };
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '');
  return { title: tool.seoTitle, description: tool.seoDescription, alternates: origin ? { canonical: `${origin}/tools/${tool.slug}` } : undefined, openGraph: { type: 'website', title: `${tool.seoTitle} | ShipKit`, description: tool.seoDescription, siteName: 'ShipKit' }, twitter: { card: 'summary', title: `${tool.seoTitle} | ShipKit`, description: tool.seoDescription } };
}
export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = toolBySlug.get(slug); if (!tool) notFound(); const category = categoryById.get(tool.category)!;
  return <main className="page-main"><div className="container"><nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href={`/categories/${category.slug}`}>{category.name}</Link><span>/</span><span>{tool.name}</span></nav>
    <header className="tool-detail-hero"><div className="tool-heading"><div className="eyebrow">{category.name.toUpperCase()} · {tool.processingMode==='browser'?'LOCAL PROCESSING':tool.processingMode==='ephemeral'?'TEMPORARY RECEIVER':'PUBLIC NETWORK LOOKUP'}</div><h1>{tool.name}</h1><p>{tool.description}</p><div className="tool-hero-meta"><span>{tool.processingMode==='browser'?'Runs in this browser':tool.processingMode==='ephemeral'?'Temporary, in-memory session':'Bounded public-network request'}</span><span>·</span><span>No account required</span></div></div><ToolIllustration toolId={tool.id} className="tool-detail-art"/></header>
    <ToolWorkbench tool={tool}/><div className="tool-info"><section className="panel"><div className="kicker">QUICK START</div><h2>How to use</h2><ol>{tool.howTo.map((step,i)=><li key={i}>{step}</li>)}</ol></section><section className="panel"><div className="kicker">UNDER THE HOOD</div><h2>How it works</h2><p>{tool.howItWorks}</p><div className="privacy-callout"><span className="privacy-dot"/><p>{tool.privacyNote}</p></div></section></div>
    <section className="section related-section"><div className="section-head"><div><div className="kicker">KEEP BUILDING</div><h2>Related workflows</h2></div><Link className="text-link" href="/tools">All tools <ArrowRight size={14}/></Link></div><div className="tool-grid tool-grid-visual">{tool.related.map(id=>{const related=tools.find(item=>item.id===id);return related?<Link className="tool-card tool-card-visual related-card" href={`/tools/${related.slug}`} key={related.id}><ToolIllustration toolId={related.id}/><div className="tool-card-copy"><span className="tool-badge">{related.processingMode==='browser'?'Runs locally':'Network tool'}</span><h3>{related.name}</h3><p>{related.description}</p></div></Link>:null})}</div></section>
  </div></main>;
}
