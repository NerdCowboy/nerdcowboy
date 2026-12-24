# 0002. Vite+ toolchain with every Oxlint category on

- Status: Accepted
- Date: 2026-12-20

## Context

Separate ESLint, Prettier, and test configs drift and are slow. The site is also a showcase, so code quality is part of the product, and much of the code is written with AI agents that benefit from hard, fast feedback.

## Decision

Use Vite+ (`vp`) for format (Oxfmt), lint (Oxlint), and test (Vitest), configured in one `vite.config.ts`. Turn every Oxlint category on as `error` (including pedantic, restriction, style, and nursery), extend `@cloudflare/oxlint-config`, and enable type-aware linting. Only rules that conflict with the stack or are impossible for a content site are turned off, each listed explicitly.

## Consequences

- One fast command (`vp check`) gives format, lint, and type feedback.
- The rule set is unusually strict: no optional chaining, ternaries, `undefined`, `instanceof`, `void`, `continue`, or `console`, and small limits on params, lines, and complexity. New contributors and agents should read `AGENTS.md` first.
- Prefer fixing code over disabling a rule. A disable needs a reason, and unused disables are errors.
