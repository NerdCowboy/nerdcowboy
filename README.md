# Nerd Cowboy

Personal site of Brent Larson — built with [Astro](https://astro.build/), React islands, and MDX, on the [Vite+](https://viteplus.dev/) toolchain.

```bash
nvm use   # Node 26+
vp install
vp run dev
```

| Script           | Description                                              |
| ---------------- | -------------------------------------------------------- |
| `vp run dev`     | Local development server                                 |
| `vp run build`   | Production build → `dist/`                               |
| `vp run preview` | Preview production build                                 |
| `vp lint`        | Oxlint (`@cloudflare/oxlint-config` + all categories)    |
| `vp fmt`         | Format with Oxfmt                                        |
| `vp test`        | Vitest unit tests                                        |
| `vp run check`   | `astro check` + `vp check` (format, lint, types) + tests |
| `vp run noIndex` | Build with `Disallow: /` robots (Netlify previews)       |

Lint, format, and test config all live in `vite.config.ts`. Use `vp run build`, not `vp build` — Astro owns the build.

Content lives in `content/blog` and `content/pages`. Drafts go in `content/blog/drafts` (gitignored).
