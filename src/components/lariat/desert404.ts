// The stashed desert 404: circling vultures, and a tumbleweed that keeps rolling
// across the stage while it's on screen, with a ground shadow tracking it.
import { between, prefersReducedMotion } from './math'
import { rollWeedOn } from './rollWeed'
import type { TumbleState } from './tumbleweedRoll'
import { initVultures } from './vultures'

interface WeedParts {
  shadow: HTMLElement
  spin: HTMLElement
  squash: HTMLElement
  weed: HTMLElement
}

const placeWeed = (
  { shadow, spin, squash, weed }: WeedParts,
  size: number,
  { angle, sx, sy, x, y }: TumbleState
): void => {
  weed.style.transform = `translate(${x.toFixed(1)}px, ${(-y).toFixed(1)}px)`
  squash.style.transform = `scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`
  spin.style.transform = `rotate(${angle.toFixed(3)}rad)`
  const lift = Math.min(1, y / (size * 1.6))
  shadow.style.transform = `translateX(${(x + size * 0.1).toFixed(1)}px) scale(${(1 - lift * 0.55).toFixed(3)})`
  shadow.style.opacity = (0.5 - lift * 0.38).toFixed(3)
}

// Re-rolls only while the stage is visible, so a background tab stays idle.
const keepRolling = (stage: HTMLElement, parts: WeedParts): void => {
  let running = false
  let visible = false
  let waiting = false

  const roll = (): void => {
    if (running) {
      return
    }
    if (!visible || document.hidden) {
      waiting = true
      return
    }
    // A weed without a width can't roll; the stage resizing brings it back.
    const size = parts.weed.offsetWidth
    if (size <= 0) {
      waiting = true
      return
    }
    waiting = false
    running = true
    rollWeedOn(stage, parts.weed, {
      onEnd: () => {
        running = false
        parts.weed.style.opacity = '0'
        globalThis.setTimeout(roll, between(900, 2700))
      },
      onStart: () => {
        parts.weed.style.opacity = '1'
      },
      render: (state) => {
        placeWeed(parts, size, state)
      },
      size,
    })
  }

  const resume = (): void => {
    if (waiting) {
      roll()
    }
  }

  new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting)
    resume()
  }).observe(stage)
  new ResizeObserver(resume).observe(stage)
  document.addEventListener('visibilitychange', resume)
  globalThis.setTimeout(roll, 350)
}

export const initDesert404 = (): void => {
  const stage = document.querySelector<HTMLElement>('[data-stage]')
  const weed = document.querySelector<HTMLElement>('[data-weed]')
  const squash = document.querySelector<HTMLElement>('[data-squash]')
  const spin = document.querySelector<HTMLElement>('[data-spin]')
  const shadow = document.querySelector<HTMLElement>('[data-shadow]')
  const still = prefersReducedMotion()

  if (stage) {
    initVultures(stage, still)
  }
  if (!stage || !weed || !squash || !spin || !shadow) {
    return
  }

  const parts: WeedParts = { shadow, spin, squash, weed }
  if (still) {
    const size = weed.offsetWidth
    placeWeed(parts, size, {
      angle: 0.4,
      sx: 1,
      sy: 1,
      x: stage.clientWidth * 0.62 - size / 2,
      y: 0,
    })
    weed.style.opacity = '1'
    return
  }
  keepRolling(stage, parts)
}
