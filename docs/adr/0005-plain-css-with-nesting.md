# 0005. Plain CSS with nesting and rem units

- Status: Accepted
- Date: 2026-12-22

## Context

The Gatsby site used Sass. Native CSS now covers nesting, custom properties, and color functions, and a preprocessor adds build cost and a second syntax.

## Decision

- Plain CSS with native nesting; no Sass. Design tokens are custom properties in `src/styles/tokens.css`.
- Sizes in rem/em so everything scales with the user's font size. px is allowed only for hairline borders, outlines, shadows, filters, text decoration, and `transform-origin` (SVG user units). Media queries use em. Stylelint enforces this.
- Class names are kebab-case (BEM `--modifiers` allowed); CSS module classes are camelCase.
- Numbers have at most 4 decimal places.

## Consequences

- No preprocessor in the toolchain.
- Pixel values from designs need converting to rem (divide by 16).
