# 0001. Astro with React islands and MDX

- Status: Accepted
- Date: 2026-12-20

## Context

The site was a Gatsby app. Most pages are static content; only a few pieces (contact form, CodePen embeds) need client-side React. Gatsby shipped a full React runtime and an offline service worker for every page.

## Decision

Migrate to Astro ([#23](https://github.com/NerdCowboy/nerdcowboy/pull/23)). Pages are `.astro`, content is MDX in `content/`, and React is used only as islands where interaction needs it. Scene interactions (lasso, tumbleweeds, sun) are plain TypeScript modules wired from Astro `<script>` tags, not React.

## Consequences

- Pages ship little or no JavaScript by default.
- Interactive code lives in framework-free `.ts` modules that are easy to unit-test.
- The old Gatsby service worker had to be retired separately (see [0006](0006-self-unregistering-service-worker.md)).
