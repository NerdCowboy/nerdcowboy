# 0003. 100% unit-test coverage threshold

- Status: Accepted
- Date: 2026-12-22

## Context

The site has a lot of small interactive logic (physics, geometry, timers, audio) that is easy to break silently. Most changes are made with AI agents, so tests are the main safety net.

## Decision

Vitest coverage thresholds are 100% for lines, branches, functions, and statements across `src/**/*.{ts,tsx}`, enforced in `pnpm run check` and CI.

## Consequences

- Logic is pushed into testable `.ts` modules, keeping `.astro` files thin.
- Unreachable defensive branches must be removed rather than covered with artificial tests (see commit `d1b05e5`).
- Coverage proves execution, not correctness; e2e tests with axe cover real pages in both themes.
