# ShipKit architecture and design

## Product architecture

ShipKit is a browser-first developer toolbox. The app is organized so adding a tool usually means: add typed metadata to the registry, implement the matching domain function or UI module, add focused tests, and the directory, category pages, search, related links, sitemap, and tool route pick it up automatically. The registry is the single source of truth; URLs use stable slugs. Initial catalog size is 35 tools, with no 35-item assumption in the code so the catalog can grow toward 100 and beyond.

### Runtime structure

- Next.js App Router with TypeScript strict mode; Server Components for page content and metadata, Client Components only for search and interactive workspaces.
- `src/lib/tools/registry.ts` owns strongly typed tool metadata, categories, related IDs, popularity and SEO content.
- `src/lib/tools/processors/` holds independent, pure domain processors (JSON/data, encoding/security, developer utilities, web inspection, API/backend, DevOps). `src/components/tools/` holds interactive tool-specific controls, shared workspace primitives, and the semantic SVG illustration system. Adding a tool must not require editing a giant component.
- `src/app/tools/[slug]` and `src/app/categories/[slug]` derive content from the registry and render useful crawlable text at request time.
- Browser-side tools run locally and never transmit input to analytics. Small, isolated server routes handle tightly constrained public DNS/HTTPS inspection, certificate inspection, and the deliberately ephemeral webhook receiver. There is no database; webhook capture is process-local, expires quickly, and is explicitly labelled best-effort in previews/deployments.
- Shared validation and SSRF controls live in `src/lib/server/`; routes return safe structured errors, cap response bytes/time, limit redirects and revalidate each destination. No unrestricted URL proxy.
- Tests use Vitest on pure processor behavior and security validators.

## Design direction

### Design Movement
A technical editorial toolbox: Ranky's outcome-first clarity, illustrated feature stories and sharp typographic hierarchy meet Interface Lineage's pattern naming, curated explanations, and humane interaction vocabulary. This is a reference-inspired system, not a copy of either product.

### Core Principles
1. Make discovery immediate: search and popular tools are the first useful actions.
2. Give every tool a purpose-drawn vector scene that explains its input, transformation, or output without mascots or generic stock art.
3. Make every tool legible: explain what it does, where processing happens, and what happened to the input.
4. Treat developer attention as scarce: dense enough to be useful, calm enough to scan; use motion as feedback and honor reduced-motion preferences.

### Color Philosophy
Warm near-white surfaces and ink-like text form the quiet workbench. One ownable signal color—ShipKit cobalt/blue—marks active controls and focus; mint/green is reserved for successful local processing, and amber/red communicate warnings and errors. Dark mode uses deep charcoal rather than pure black.

### Layout Paradigm
Editorial landing page with a left-aligned, outcome-led hero and a compact live search action; a navigable category strip; a tool directory that reads like a curated index rather than a dashboard; tool pages pair concise context with a focused workspace. On desktop the tool workspace can use a narrow explanation rail beside a larger editor; on mobile the explanation moves below the controls.

### Signature Elements
- Small uppercase monospace section labels and numbered/pattern-like tool identifiers.
- A crisp cobalt focus ring and subtle one-pixel rules to make state changes easy to see.
- Compact, real interaction states (copied, validated, saved locally) instead of decorative counters or fake activity.

### Interaction Philosophy
Search supports keyboard navigation and Cmd/Ctrl+K. Tool actions are reversible, explicit, and stateful; copy/download controls report actual results. Hover states never contain essential information. Errors identify the field and a useful next step. Recent tools stay in local storage only.

### Animation
Use short 120–200ms opacity/transform transitions for focus, result entry, menus, and mobile navigation. Avoid scroll hijacking, cursor trails, perpetual animation, and heavy WebGL. Respect `prefers-reduced-motion` by removing nonessential transitions.

### Typography System
A high-legibility system sans stack for headings and body; a system monospace stack for code, keyboard shortcuts, labels, and output. Use large but restrained display text, compact labels, and generous line-height in help copy; do not ship remote fonts. Original SVG diagrams use shared palette tokens and interface-like geometry, adapting through CSS variables in both persisted themes.

### Brand Essence
ShipKit is the practical, privacy-first utility shelf for developers who want to build and ship without signing up or handing their code to another service. Personality: capable, direct, considerate.

### Brand Voice
Headlines state a useful outcome; controls use direct verbs; supporting copy says what is local, what is limited, and what happens next. Examples: “Format it. Keep it local.” “One toolbox, from first parse to final deploy.”

### Wordmark & Logo
A small route/arrow glyph built from a two-stroke outline—an abstract ship's bow and forward slash—paired with a custom-spaced ShipKit wordmark. Render as a self-contained SVG/CSS mark, not a stock icon.

### Signature Brand Color
ShipKit cobalt `#3157D5` (dark-mode accent `#91A8FF`).

## Scalability and security

- Use string-literal tool IDs/slugs and type-check all categories and relations.
- Derive category counts, search, navigation, related links and route params from the registry; no duplicated tool lists.
- Avoid database/auth in the MVP. Browser tools run locally. Network routes are allowlisted by operation, not generic pass-through.
- Never log tool inputs, tokens, environment values, or webhook bodies. Webhook captures are bounded and auto-expire.
- A known limitation is that ephemeral webhook storage is process-local; do not describe it as durable or reliable across restarts or instances.
