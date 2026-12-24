# 0004. Lightning CSS as the CSS transformer

- Status: Accepted
- Date: 2026-12-22

## Context

Vite's default CSS pipeline (PostCSS without plugins) doesn't add vendor prefixes, and the site uses modern CSS (nesting, `mask`, `backdrop-filter`, `color-mix`).

## Decision

Set `vite.css.transformer: 'lightningcss'` in `astro.config.mjs`. `lightningcss` is a direct dev dependency, ignored by Knip because only config references it.

## Consequences

- Vendor prefixes and syntax lowering happen automatically.
- Lightning CSS merges transform-related properties. When a rule sets both `transform` and `translate`, it drops `translate`. This broke the header social tooltip centering. Put `translate` in a separate rule from `transform`:

  ```css
  .tip::after {
    transform: rotate(-8deg);
  }

  .tip:not(:last-child)::after {
    translate: -50% 0;
  }
  ```

- When dev output differs from source CSS, inspect the served stylesheet before assuming a cascade problem.
