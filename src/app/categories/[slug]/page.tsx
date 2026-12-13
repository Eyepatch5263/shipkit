import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { categoryBySlug, toolsInCategory } from '@/lib/tools/registry';
import { ToolIllustration } from '@/components/tools/tool-illustration';
export function generateStaticParams() { return [...categoryBySlug.keys()].map(slug => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const category = categoryBySlug.get(slug);
  return category ? { title: `${category.name} Developer Tools`, description: category.description } : { title: 'Category not found', robots: { index: false } };
}
export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const category = categoryBySlug.get(slug); if (!category) notFound();
  const items = toolsInCategory(category.id); const lead = items[0];
  return <main className="page-main"><div className="container"><nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/tools">Tools</Link><span>/</span><span>{category.name}</span></nav>
    <header className="category-hero"><div><div className="eyebrow">TOOL CATEGORY · {String(items.length).padStart(2,'0')} UTILITIES</div><h1>{category.name}</h1><p>{category.description} Each utility opens into its own focused workspace with clear instructions and privacy notes.</p><Link className="button-outline" href={`/tools?category=${category.id}`}>Browse this collection <ArrowRight size={15}/></Link></div><ToolIllustration toolId={lead.id} className="category-hero-art"/></header>
    <div className="section-head directory-section-head"><div><div className="kicker">THE COLLECTION</div><h2>{items.length} focused tools</h2></div></div><div className="tool-grid tool-grid-visual">{items.map((t,i)=><Link className="tool-card tool-card-visual" href={`/tools/${t.slug}`} key={t.id}><ToolIllustration toolId={t.id}/><div className="tool-card-copy"><div className="tool-card-meta"><span className="tool-badge">{t.processingMode==='browser'?'Runs locally':t.processingMode==='ephemeral'?'Temporary':'Network tool'}</span><span className="tool-number">{String(i+1).padStart(2,'0')}</span></div><h2>{t.name}</h2><p>{t.description}</p><span className="tool-card-open">Open tool <ArrowRight size={14}/></span></div></Link>)}</div>
  </div></main>;
}
