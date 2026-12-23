# AGENTS.md

Guidance for AI agents (and humans) working on nerdcowboy.com, Brent Larson's personal site.

Read this first, then:

- `docs/memory-bank/` for project context and current state. Update `activeContext.md` and `progress.md` when you finish meaningful work.
- `docs/adr/` for why things are the way they are. Add an ADR when you make a decision someone might later ask "why?" about.

## Stack

Astro 7 static site with React 19 islands and MDX, on the Vite+ toolchain (`vp`). Deployed to Netlify. Node 26+, pnpm 12.

## Commands

| Command                        | What it does                                                            |
| ------------------------------ | ----------------------------------------------------------------------- |
| `pnpm run dev`                 | Astro dev server (port 4321)                                            |
| `pnpm exec vp check --fix`     | Format + lint + type-check, with autofixes. Run after every edit.       |
| `pnpm run check`               | `astro check`, `vp check`, stylelint, Knip, Vitest with 100% coverage   |
| `pnpm run build`               | Production build to `dist/` (use this, not `vp build`; Astro owns it)   |
| `pnpm run check:dist`          | html-validate, linkinator, Playwright e2e (needs a fresh `build` first) |
| `pnpm exec vp test run <file>` | Run one Vitest file                                                     |

CI (`.github/workflows/ci.yml`) runs `check`, `build`, then `check:dist`. A change is done when `pnpm exec vp check --fix` then `pnpm run check` pass.

## Layout

- `src/pages/`: routes. `[...slug].astro` renders `content/pages`; `blog/` renders `content/blog`.
- `src/layouts/`: `BaseLayout.astro` and `SiteLayout.astro` (document head, fonts, inline theme bootstrap, header, footer, scenes).
- `src/components/site/`: site chrome (header, footer, theme menu, night sky, campfire, SVG filters).
- `src/components/lariat/`: Lariat theme interactions (lasso, tumbleweeds, dust, vultures, cowbell, dusk sun, 404 desert).
- `src/lib/`: pure helpers (posts, RSS, contact form, code copy). Keep logic here so it is unit-testable.
- `src/styles/`: `tokens.css` (design tokens), `base.css`, `globals.css`, and `site/*.css` per area.
- `content/`: MDX blog posts and pages. `content/blog/drafts/` is gitignored.
- `e2e/`: Playwright smoke and interaction tests (axe WCAG 2.2 AA, light and dark).

## Rules that bite

Lint is Oxlint with every category on `error` plus `@cloudflare/oxlint-config` (see `vite.config.ts`). Prefer fixing code over disabling rules. It bans, among others: optional chaining, ternaries, `undefined`, `instanceof`, `void`, `continue`, and `console`. Limits: `max-params` 3, `max-lines` 300, complexity 20, `vitest/max-expects` 5.

- **Coverage is 100%** for `src/**/*.{ts,tsx}` (lines, branches, functions, statements). Put DOM logic in `.ts` modules with tests; don't add unreachable fallbacks just to satisfy types.
- **CSS:** plain CSS with nesting. No Sass. Units in rem/em; px only for hairlines, outlines, shadows, filters, and `transform-origin` (stylelint enforces this). Media queries use `em`. Classes are kebab-case; CSS modules are camelCase. Numbers have at most 4 decimal places.
- **Lightning CSS** is the CSS transformer. It drops `translate` when the same rule also sets `transform`; put `translate` in its own rule (see ADR 0004).
- **Hover animations:** don't drive restartable animations with `:hover` alone. Chrome restyles before `mouseleave` fires, so the animation restarts. Use a JS-managed state class (see `dusk.ts`).
- **Theme:** `data-theme` on `<html>` is always resolved (`light` or `dark`). Theme color fades stay under 0.2s.
- **Copy:** no em dashes in user-facing text.
- **Prefer whitespace over dividers** in layouts.
- **Brand assets** come from the site, not new inventions: `leather-strap.jpg` (stitched strap), `leather-tile.jpg`, `#lr-stamp` / `#lr-stamp-sm` (pressed into leather), `#lr-ink-stamp` (ink on paper).

## Don't touch

- `public/` (including `sw.js`, the self-unregistering service worker) and `netlify.toml`.
- `src/media/images/recommendation-brian.png`.
- `src/pages/_404-desert.astro` and its dependencies (Knip entry point).

## Git

- Commits are SSH-signed via 1Password. Agents need unsandboxed permissions to commit, push, or use `gh`.
- Commit and push by default when work is done and checks pass.
- Leave any browser you drive on `about:blank` when done.
