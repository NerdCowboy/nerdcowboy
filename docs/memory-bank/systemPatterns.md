# System patterns

## Pages and content

- Astro pages in `src/pages/` render MDX from `content/` through the collections in `src/content.config.ts`.
- `src/lib/` holds pure functions (post listing, RSS items, asset lookup, contact form validation). Pages and components stay thin and call into it.

## Interactive scenes

- Each Lariat interaction is a small `.ts` module in `src/components/lariat/` or `src/components/site/` with an `init*` function, wired from an Astro component's `<script>`.
- Modules split pure math and geometry (`lassoGeometry.ts`, `math.ts`) from DOM wiring (`lasso.ts`, `dom.ts`) so the math is tested directly and the DOM parts are tested with happy-dom.
- Restartable hover animations use JS-managed state classes rather than `:hover` alone. Example: `dusk.ts` swaps `is-dusk` for `is-dusk-fading` atomically so the sun doesn't snap back to its start on hover-off.
- Motion respects `prefers-reduced-motion` in CSS and in e2e (`reducedMotion: 'reduce'`).

## Theme

- An inline script in `SiteLayout.astro` resolves the theme before first paint and always sets `data-theme="light|dark"` on `<html>` (and the dark `theme-color`, which must match `--bg` in `tokens.css`). CSS keys off `data-theme` only; no duplicated `prefers-color-scheme` blocks.
- `theme.ts` stores the explicit choice in `localStorage` and follows the system preference when set to auto.
- Theme color transitions stay under 0.2s.

## Styling

- Plain CSS with nesting. Tokens in `src/styles/tokens.css`, global rules in `base.css` / `globals.css`, per-area files in `src/styles/site/`.
- rem/em everywhere except hairlines, outlines, shadows, filters, and `transform-origin`.
- Brand textures and effects:
  - `leather-strap.jpg`: stitched strap used for the header strap, footer top, and tooltips. The stitch line sits near the bottom of the photo; crop with `background-position` rather than redrawing stitches.
  - `leather-tile.jpg`: repeating leather body (footer).
  - SVG filters in `SiteFilters.astro`: `#lr-stamp` and `#lr-stamp-sm` press shapes into leather (built by `StampFilter.astro`); `#lr-ink-stamp` roughens ink on paper (`InkStamp.astro`, post headings).
  - Footer icons are a solid disc with the glyph masked out, then the stamp filter.

## Testing

- Unit tests sit next to their module (`foo.ts` and `foo.test.ts`; DOM-heavy ones as `foo.dom.test.ts`).
- Keep each test to 5 expects or fewer; split tests rather than raising the limit.
- Don't add code paths that only tests can reach. If a branch is unreachable, remove it.
