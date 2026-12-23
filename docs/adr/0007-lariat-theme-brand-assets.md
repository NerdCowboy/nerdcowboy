# 0007. Lariat theme built from real brand assets

- Status: Accepted
- Date: 2026-12-22

## Context

The Lariat redesign gives the site a western identity: leather, stitching, branded stamps, rope, desert scenes. Generic stand-ins (CSS dashed borders as "stitching", stock icon outlines, gradient boxes) read as off-brand and AI-generated.

## Decision

Brand surfaces reuse the same assets everywhere, including off-site material like the resume:

- **Stitched leather:** `src/media/images/leather-strap.jpg`, cropped with `background-position` so its photographed stitch line shows. Don't draw stitches with CSS.
- **Leather body:** `src/media/images/leather-tile.jpg`.
- **Pressed into leather:** the `#lr-stamp` / `#lr-stamp-sm` SVG filters from `StampFilter.astro`, applied to a solid disc with the glyph masked out (footer icons).
- **Ink on paper:** the `#lr-ink-stamp` filter (`InkStamp.astro`, post headings).
- **Type:** Fraunces for display, Instrument Sans for body.

## Consequences

- New brand elements should start from these assets; if a new one is needed, add it to the site first so it has one source.
- SVG filters are raster effects; in PDF output they render as images, so keep text outside filtered elements.
