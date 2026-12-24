// Vultures riding a thermal over the 404 desert. Each one circles an ellipse
// (a flat circle seen from the ground), growing and darkening on the near side
// and banking through the turns. Get the cursor close and they flap off, then
// glide back in a while later.
import { TAU, between, clamp, easeOutCubic } from './math'

type Mode = 'circle' | 'flee' | 'gone' | 'return'

interface Size {
  height: number
  width: number
}

interface Bird {
  el: HTMLElement
  // Orbit, as fractions of the stage.
  cx: number
  cy: number
  rx: number
  ry: number
  period: number
  phase: number
  dir: number
  mode: Mode
  x: number
  y: number
  vx: number
  vy: number
  // Where a returning glide begins.
  startX: number
  startY: number
  since: number
}

const ORBITS = [
  { cx: 0.34, cy: 0.13, dir: 1, period: 13, phase: 0.4, rx: 0.16, ry: 0.04 },
  { cx: 0.64, cy: 0.1, dir: -1, period: 16, phase: 2.6, rx: 0.12, ry: 0.03 },
  { cx: 0.5, cy: 0.06, dir: 1, period: 19, phase: 4.4, rx: 0.09, ry: 0.02 },
]
const SPOOK_RADIUS = 0.13
const RETURN_MS = 4200

const orbitPoint = (
  bird: Bird,
  seconds: number,
  stage: Size
): { x: number; y: number; theta: number } => {
  const theta = bird.phase + (bird.dir * TAU * seconds) / bird.period
  const lift = Math.sin(seconds * 0.23 + bird.phase) * 0.012
  return {
    theta,
    x: (bird.cx + bird.rx * Math.cos(theta)) * stage.width,
    y: (bird.cy + bird.ry * Math.sin(theta) + lift) * stage.height,
  }
}

const place = (
  bird: Bird,
  { depth, roll, scale }: { depth: number; roll: number; scale: number }
): void => {
  const { el, x, y } = bird
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${roll.toFixed(2)}deg) scale(${scale.toFixed(3)})`
  el.style.opacity = (0.55 + depth * 0.3).toFixed(3)
}

const circle = (bird: Bird, seconds: number, stage: Size): void => {
  const { theta, x, y } = orbitPoint(bird, seconds, stage)
  const near = Math.sin(theta)
  bird.x = x
  bird.y = y
  place(bird, {
    depth: (near + 1) / 2,
    // Inside wing dips through the ends of the loop, plus a soaring teeter.
    roll: -11 * Math.cos(theta) + 3.5 * Math.sin(seconds * 1.9 + bird.phase),
    scale: 1 + near * 0.14,
  })
}

const flee = (
  bird: Bird,
  { dt, now }: { dt: number; now: number },
  stage: Size
): void => {
  // Heavy birds: a few labored wingbeats to build speed, then climbing away.
  bird.vx += Math.sign(bird.vx) * 110 * dt
  bird.vy -= 120 * dt
  bird.x += bird.vx * dt
  bird.y += bird.vy * dt
  const age = Math.min(1, (now - bird.since) / 2600)
  place(bird, {
    depth: 0.8 - age * 0.5,
    roll: Math.max(-24, Math.min(24, bird.vx / 18)),
    scale: 1.1 - age * 0.45,
  })
  if (bird.y < -80 || bird.x < -100 || bird.x > stage.width + 100) {
    bird.mode = 'gone'
    bird.since = now + between(7000, 12_000)
    bird.el.classList.remove('is-flapping')
    bird.el.style.opacity = '0'
  }
}

const glideBack = (
  bird: Bird,
  { now, seconds }: { now: number; seconds: number },
  stage: Size
): void => {
  const t = Math.min(1, (now - bird.since) / RETURN_MS)
  const target = orbitPoint(bird, seconds, stage)
  const k = easeOutCubic(t)
  bird.x = bird.startX + (target.x - bird.startX) * k
  bird.y = bird.startY + (target.y - bird.startY) * k
  const near = Math.sin(target.theta)
  place(bird, {
    depth: ((near + 1) / 2) * k,
    roll: -11 * Math.cos(target.theta) * k + (1 - k) * 8,
    scale: 0.7 + (0.3 + near * 0.14) * k,
  })
  if (t >= 1) {
    bird.mode = 'circle'
  }
}

const spook = (bird: Bird, px: number, now: number): void => {
  const away = Math.sign(bird.x - px) || 1
  bird.mode = 'flee'
  bird.since = now
  bird.vx = away * between(70, 110)
  bird.vy = -between(30, 60)
  bird.el.classList.add('is-flapping')
}

export const initVultures = (stage: HTMLElement, still: boolean): void => {
  const els = stage.querySelectorAll<HTMLElement>('[data-vulture]')
  const birds: Array<Bird> = [...els].map((el, i) => {
    const { cx, cy, dir, period, phase, rx, ry } = ORBITS[i % ORBITS.length]
    return {
      cx,
      cy,
      dir,
      el,
      mode: 'circle',
      period,
      phase,
      rx,
      ry,
      since: 0,
      startX: 0,
      startY: 0,
      vx: 0,
      vy: 0,
      x: 0,
      y: 0,
    }
  })

  let rect = stage.getBoundingClientRect()
  const placeStill = (): void => {
    if (still) {
      for (const bird of birds) {
        circle(bird, 0, rect)
      }
    }
  }
  const measure = (): void => {
    rect = stage.getBoundingClientRect()
    placeStill()
  }
  new ResizeObserver(measure).observe(stage)
  placeStill()
  if (still) {
    return
  }
  // Scrolling only shifts the stage's offset, which just the pointer needs.
  let scrolled = false
  globalThis.addEventListener(
    'scroll',
    () => {
      scrolled = true
    },
    { passive: true }
  )

  const start = performance.now()
  const clock = { last: start, visible: false }

  const tick = (now: number): void => {
    if (!clock.visible) {
      return
    }
    const dt = clamp((now - clock.last) / 1000, 0, 0.05)
    clock.last = now
    const seconds = (now - start) / 1000
    for (const bird of birds) {
      if (bird.mode === 'circle') {
        circle(bird, seconds, rect)
      } else if (bird.mode === 'flee') {
        flee(bird, { dt, now }, rect)
      } else if (bird.mode === 'return') {
        glideBack(bird, { now, seconds }, rect)
      } else if (now > bird.since) {
        // Back in from above, wide of where they'll pick the thermal up again.
        bird.mode = 'return'
        bird.since = now
        bird.startX = (bird.cx + between(-0.25, 0.25)) * rect.width
        bird.startY = -40
      }
    }
    requestAnimationFrame(tick)
  }

  new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const wasVisible = clock.visible
      clock.visible = entry.isIntersecting
      if (clock.visible && !wasVisible) {
        clock.last = performance.now()
        requestAnimationFrame(tick)
      }
    }
  }).observe(stage)

  const scatter = (e: PointerEvent): void => {
    if (scrolled) {
      scrolled = false
      rect = stage.getBoundingClientRect()
    }
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    const reach = SPOOK_RADIUS * rect.width
    const now = performance.now()
    for (const bird of birds) {
      if (
        bird.mode === 'circle' &&
        Math.hypot(bird.x - px, bird.y - py) < reach
      ) {
        spook(bird, px, now)
      }
    }
  }
  stage.addEventListener('pointermove', scatter)
  stage.addEventListener('pointerdown', scatter)
}
