# ShipKit product requirements

## Product
ShipKit is a free, no-account, privacy-first browser toolbox for developers. Tagline: “Everything you need to build and ship.” The user requests a production-quality, working website—not a static mock—and explicitly asks that the repository scale from 35 initial tools toward 100 tools by adding independent modules to a central registry.

## UX and visual references
Use the supplied https://ranky.dev and https://interfacelineage.com as design references: clear outcome-led copy, strong typographic hierarchy, focused CTAs, compact but useful information, explicit pattern/tool naming and editorial explanations. Every tool and feature collection should include a relevant, original vector illustration that explains its transformation or result; use precise product-like diagrams and interface schematics, never cartoon characters or generic stock art. Use https://ui.wensity.com/components and https://reactbits.dev as inspiration for accessible components and restrained micro-interaction only. Do not copy reference content or turn the app into a generic dashboard. Support responsive layouts, keyboard access, visible focus, persistent light/dark mode, and reduced motion.

## Core application
- A central strongly typed catalog drives homepage sections, directory, category pages, search, tool routes, related links and sitemap.
- Each tool route has unique title/description, explanation, how-to, related tools and useful error handling.
- Global local search covers name, description, category, keywords and aliases, supports keyboard navigation and Cmd/Ctrl+K, and records recent tools locally.
- Support privacy-safe browser processing wherever practical; no tool inputs are sent to analytics.
- Initial catalog has 35 specified utilities in 6 categories. Code must not assume that 35 is the maximum.
- Implement discrete, maintainable tool modules and tests; do not build one monolithic tool component.

## Initial catalog
1–6 JSON Formatter, JSON Validator, JSON Minifier, JSON to YAML, YAML to JSON, CSV to JSON.
7–12 Base64 Encoder/Decoder, URL Encoder/Decoder, JWT Decoder, Hash Generator (SHA-1/256/384/512, Web Crypto), UUID Generator (bulk), HTML Entity Encoder/Decoder.
13–19 Regex Tester (guard against catastrophic execution), Cron Expression Parser, Timestamp Converter, Unix Time Converter, Color Converter, Text Diff Checker, Markdown Previewer (sanitized).
20–26 Website Inspector (strict SSRF protections), HTTP Header Checker, SSL Certificate Checker, DNS Lookup, Redirect Checker, Open Graph Preview, Robots.txt Generator.
27–30 HTTP Request Builder (GET/POST/PUT/PATCH/DELETE, headers/query/body, response/timing/formatting), cURL Converter, Webhook Tester (temporary endpoints, bounded/expiring payloads and honest process-local limitation), JSON Schema Validator.
31–35 Dockerfile Generator, Docker Compose Generator, .gitignore Generator, Environment Variable Formatter, Nginx Config Generator with production-review warning.

## Network and storage boundaries
No database in MVP unless a real requirement arises. Network-inspection endpoints must reject private/internal/reserved IPs, restrict HTTP(S) and ports, validate all DNS answers, pin approved DNS results for a request, revalidate redirects, limit request time/size/count, and return safe structured data. Do not create a generic URL-fetch proxy. HTTP Request Builder must explain browser CORS limitations rather than proxying arbitrary URLs. Webhook sessions may be process-local and ephemeral only if that limitation is clearly visible; never call them reliable or durable.

## SEO and accessibility
Unique route metadata, useful server-rendered tool explanations, canonical/OG absolute URLs only when an actual site origin is configured, robots.txt, sitemap.xml, semantic heading order, internal linking, 404 for unknown tools/categories, and valid structured data without fabricated reviews. Accessible controls, keyboard navigation, reduced motion and mobile responsiveness.

## Delivery / current agreed scope
Build the full catalog foundation and implement tools as discrete, working units, starting with broadly useful local tools, then complete available modules. Do not fabricate external network results, merchant integrations, analytics, certificates, or webhook events. Clearly disclose any feature that depends on platform infrastructure not configured. No authentication, database, paid service, or user-file upload is required for basic tools.
