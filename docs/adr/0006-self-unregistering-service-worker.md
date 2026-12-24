# 0006. Self-unregistering service worker

- Status: Accepted
- Date: 2026-12-21

## Context

The Gatsby site registered an offline service worker at `/sw.js`. Returning visitors kept getting the cached Gatsby site after the Astro migration, because their browser still had the old worker.

## Decision

Ship a replacement `public/sw.js` that skips waiting, deletes every cache, unregisters itself, and reloads open tabs onto the live site ([#24](https://github.com/NerdCowboy/nerdcowboy/pull/24)). `netlify.toml` serves it with `Cache-Control: no-cache` so browsers pick up the replacement.

## Consequences

- Returning visitors are migrated off the old cache without any action.
- Keep `public/sw.js` and its `netlify.toml` header in place; removing them would strand any visitor who hasn't returned since the migration.
- The new site doesn't register a service worker.
