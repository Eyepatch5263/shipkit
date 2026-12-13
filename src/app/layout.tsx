import type { Metadata } from 'next';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'ShipKit — Everything you need to build, debug, inspect and ship', template: '%s | ShipKit' },
  description: 'A free, privacy-first developer workspace for genuine website audits, code debugging, API inspection and deployment tools. No signup.',
  applicationName: 'ShipKit',
  icons: { icon: '/icon.svg' },
  openGraph: { type: 'website', siteName: 'ShipKit', title: 'ShipKit — Everything you need to build and ship', description: 'Free, privacy-first developer workflows and genuine Lighthouse website audits.' },
  twitter: { card: 'summary', title: 'ShipKit — Everything you need to build and ship', description: 'Free, privacy-first developer workflows.' },
};
function Header() { return <header className="topbar"><div className="container topbar-inner"><Link href="/" className="brand" aria-label="ShipKit home"><span className="brand-mark" aria-hidden="true">↗</span>ShipKit</Link><nav className="nav" aria-label="Main navigation"><Link href="/tools/website-audit-studio">Website Audit</Link><Link href="/categories/developer-essentials">Developer Tools</Link><Link href="/categories/api-toolkit">API Toolkit</Link><Link href="/categories/devops-toolkit">DevOps</Link><Link href="/categories/generators-preview">Generators</Link><Link href="/changelog">Changelog</Link><Link className="nav-search" href="/tools" aria-label="Search all tools"><Search size={17}/></Link><ThemeToggle/></nav></div></header>; }
function Footer() { return <footer className="footer"><div className="container"><div className="footer-top"><div><Link href="/" className="brand"><span className="brand-mark" aria-hidden="true">↗</span>ShipKit</Link><p className="notice">Everything you need to build, debug, inspect and ship.</p></div><div className="footer-links"><Link href="/tools">All tools</Link><Link href="/about">About</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/changelog">Changelog</Link><Link href="/support">Support</Link></div></div><div style={{ marginTop: 28 }}><small>© {new Date().getFullYear()} ShipKit. Free tools, thoughtfully made.</small></div></div></footer>; }
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en"><body><Header/>{children}<Footer/></body></html>; }
