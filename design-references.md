# ShipKit design references

- https://ranky.dev — Reference cues used: outcome-first headline; concise explanation of the problem and what a tool reveals; strong typography and direct calls to action; calm trust/privacy statements; report-style metadata hierarchy. Do not copy its copy or SEO-monitoring product.
- https://interfacelineage.com/ — Reference cues used: editorial curation, named patterns, clear principles, distinctive but quiet typography and explanatory context; content that helps a person understand why an interaction works. Do not copy its catalog content or membership model.
- https://ui.wensity.com/components — Reference for source-owned React/Tailwind components, code diffs, tabs and light motion. ShipKit uses restrained transitions only, not glass/WebGL/showcase effects.
- https://reactbits.dev/ — Reference for optional component patterns and micro-interactions. The product favors keyboard accessibility, low JS weight and reduced-motion behavior over attention-grabbing animations.

Implementation choice: follow Ranky's feature-led use of explanatory visuals, but interpret it as original, compact product diagrams instead of cartoon art. ShipKit draws tool-specific SVG scenes in `src/components/tools/tool-illustration.tsx`; these show recognizable inputs, transformations and outputs, are driven by typed tool IDs, and adapt to light/dark theme tokens. No found stock art or copied Ranky assets are used.
