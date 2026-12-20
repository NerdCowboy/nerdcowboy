# Nerd Cowboy

Personal site of Brent Larson — built with [Astro](https://astro.build/), React islands, and MDX.

```bash
nvm use   # Node 26+
pnpm install
pnpm dev
```

| Script         | Description                                           |
| -------------- | ----------------------------------------------------- |
| `pnpm dev`     | Local development server                              |
| `pnpm build`   | Production build → `dist/`                            |
| `pnpm preview` | Preview production build                              |
| `pnpm lint`    | Oxlint (`@cloudflare/oxlint-config` + all categories) |
| `pnpm fmt`     | Format with Oxfmt                                     |
| `pnpm test`    | Vitest unit tests                                     |
| `pnpm check`   | Format check + lint + tests + `astro check`           |
| `pnpm noIndex` | Build with `Disallow: /` robots (Netlify previews)    |

Content lives in `content/blog` and `content/pages`. Drafts go in `content/blog/drafts` (gitignored).
