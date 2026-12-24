# 0008. JS state classes for hover animations

- Status: Accepted
- Date: 2026-12-23

## Context

The footer sun rises on hover and should fade out in place on hover-off. Driving it with `:hover` (even with an extra fading class added on `mouseleave`) restarted the animation: Chrome restyles when `:hover` is lost, before the `mouseleave` handler runs, so the sun snapped back to its start for a frame.

## Decision

Animations that must persist through hover-off are keyed on JS-managed classes, not `:hover`. `dusk.ts` adds `is-dusk` on `mouseenter` and `focusin`, then on leave swaps it for `is-dusk-fading` in one step and removes that after the fade duration. CSS selectors match `.is-dusk` and `.is-dusk-fading` together so the animation is never unset mid-transition.

## Consequences

- No restart flicker; behavior is the same for mouse and keyboard focus.
- Each such animation needs a small module with timer tests (see `duskCallOff.test.ts`).
- Purely decorative hover effects that can restart harmlessly can still use `:hover`.
