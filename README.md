# ShipKit

ShipKit is a free, no-account developer workspace for auditing websites, solving common coding tasks, working with APIs, and preparing deployment configuration.

## Main workspaces

- **Website Audit Studio** — authentic Google PageSpeed Insights / Lighthouse mobile and desktop reports, CrUX field data when returned by Google, and separately labelled public HTTP, TLS, DNS, metadata, redirects, `robots.txt`, and sitemap checks.
- **JSON Studio** — format, validate, minify, and convert JSON/YAML.
- **Encoding Studio** — Base64, URL component, and HTML entity encoding/decoding.
- **Date & Time Toolkit** — Unix timestamps, date conversion, and five-field cron parsing.
- **Docker Toolkit** — Dockerfile and Docker Compose starter generation.
- **SEO Generator** — `robots.txt`, XML sitemap, and metadata generation.

Other focused tools remain standalone, including JWT Decoder, Regex Tester, Text Diff Checker, Color Converter, Markdown Previewer, UUID Generator, API Request Builder, cURL Converter, Webhook Tester, JSON Schema Validator, and CSV to JSON. Former standalone URLs for consolidated operations redirect to the matching workspace and mode.

## Local development

Requirements: Node.js and pnpm.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Run the test suite and optimized production build:

```sh
pnpm test
pnpm build
```

## PageSpeed Insights configuration

Website Audit Studio uses Google's [PageSpeed Insights API v5](https://developers.google.com/speed/docs/insights/v5/reference/pagespeedapi/runpagespeed) to retrieve actual Lighthouse results. It does not estimate or fabricate category scores. Configure the API key on the server only:

```sh
GOOGLE_PAGESPEED_API_KEY=your-server-side-key
```

In Vercel, add `GOOGLE_PAGESPEED_API_KEY` under the project's server-side environment variables, then redeploy. Do not use a `NEXT_PUBLIC_` prefix, commit a key, or expose it to browser code. Enable the PageSpeed Insights API in Google Cloud and restrict the key to that API; configure quota protections appropriate to the deployment. Until configured, the route returns an explicit configuration error rather than a fake report.

For absolute canonical URLs and a populated sitemap, also set:

```sh
NEXT_PUBLIC_SITE_URL=https://your-production-domain.example
```

The PageSpeed route validates submitted targets, permits only public HTTP(S) URLs, allows mobile/desktop strategies and a fixed Lighthouse category list, limits request rates and sizes, applies an upstream timeout, and returns `Cache-Control: no-store`. Google's service resolves and fetches the target independently; ShipKit cannot pin Google's DNS resolution. Local/private and authenticated sites are unsupported. Technical checks made directly by ShipKit use the existing public-target validation and revalidate redirect destinations.

The in-memory rate limiter is best-effort and process-local; it is not a cross-instance quota system. Configure upstream Google Cloud quota controls, and consider shared rate-limit infrastructure if deployment traffic warrants it. No report persistence is enabled; exported JSON, browser clipboard use, and print/PDF are user-initiated.
