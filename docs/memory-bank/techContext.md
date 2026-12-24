# Tech context

## Runtime and build

- Node 26 (`.nvmrc`), pnpm 12 (`packageManager` pins the exact version).
- Astro 7 with `@astrojs/react`, `@astrojs/mdx`, `@astrojs/sitemap`, `@astrojs/rss`.
- Vite+ (`vite-plus`) provides `vp` for format (Oxfmt), lint (Oxlint), and test (Vitest). `vite` is overridden to the Vite+ core via the pnpm catalog.
- CSS goes through Lightning CSS (`astro.config.mjs`), which adds vendor prefixes. See [ADR 0004](../adr/0004-lightning-css-transformer.md).
- SVGs import as React components through `vite-plugin-svgr`.

## Quality gates

- `vite.config.ts` holds format, lint, and test config.
- Oxlint: all categories on `error`, type-aware, plus `@cloudflare/oxlint-config`. See [ADR 0002](../adr/0002-vite-plus-strict-oxlint.md).
- Stylelint: `stylelint-config-standard` plus Astro HTML support, with a px ban except for hairlines.
- Knip for dead code and unused dependencies (`knip.json`).
- Vitest with v8 coverage at 100% on `src/**/*.{ts,tsx}`. See [ADR 0003](../adr/0003-full-unit-coverage.md).
- Playwright e2e in `e2e/` against `astro preview` on port 4322, with axe checks and reduced motion.
- html-validate and linkinator on `dist/`.

## Deployment

- Netlify builds with `pnpm run build` and publishes `dist/`.
- Deploy previews and branch deploys run `pnpm run noIndex`, which adds a `Disallow: /` robots file.
- The `preview-link.yml` workflow writes the Netlify preview URL into the PR body.
- `public/sw.js` is a self-unregistering service worker that clears the old Gatsby site's offline cache. See [ADR 0006](../adr/0006-self-unregistering-service-worker.md).

## Dependency security

Transitive vulnerabilities with no upstream fix are patched with `overrides` in `pnpm-workspace.yaml`, each with a comment naming the parent package that pins the old version. Remove an override once the parent ships a fixed range.
