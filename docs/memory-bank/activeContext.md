# Active context

_Last updated: 2026-12-23_

## Current focus

The Lariat redesign on the `lariat-redesign` branch ([PR #25](https://github.com/NerdCowboy/nerdcowboy/pull/25)).

## Recent changes

- Social tooltips in the header were off-center because Lightning CSS stripped `translate` from a rule that also set `transform`. Fixed by giving `translate` its own rule.
- The footer sun no longer jumps back to its start on hover-off; `dusk.ts` manages `is-dusk` / `is-dusk-fading` classes.
- Patched transitive Dependabot alerts (css-what, domutils, glob, minimatch) with pnpm overrides. The esbuild alert only exists on `master` and clears when this branch merges.
- Added `AGENTS.md`, this memory bank, and `docs/adr/`.
- Added schema.org JSON-LD (`src/lib/structuredData.ts`): Person and WebSite on every indexable page, plus BlogPosting on posts. Added `/llms.txt` (`src/lib/buildLlmsTxt.ts`) and `rel="me"` on header social links.

## Open threads

- A stash named "lariat untracked" holds untracked files from the `sw-unregister` branch. Restore it if work resumes there.
- The 2026 resumes are generated outside the repo (Playwright HTML-to-PDF using the site's leather, stitching, and stamp assets) and copied into `public/` (`brent_larson_resume.pdf` and `brent-larson-resume-no-contact-info.pdf`). Only the no-contact version is linked on the About page.
