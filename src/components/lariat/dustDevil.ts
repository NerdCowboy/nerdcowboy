// A dust devil that spins up off the footer's desert floor, wanders a little way
// along the ground, and collapses. Three layers sell it: a soft haze for the
// column's body, short streaks along each grain's orbit so the spin reads, and
// fine specks plus debris flung off the base where it scours the dirt.
import {
  TAU,
  between,
  clamp,
  clamp01,
  pixelRatio,
  prefersReducedMotion,
  smooth,
} from './math'
import type { Grain } from './dustGrains'
import {
  DARK,
  FUNNEL_HEIGHT,
  MID,
  drawGrains,
  newGrain,
  topFade,
} from './dustGrains'
import { windDown, windUp } from './tumbleSound'

interface Debris {
  age: number
  life: number
  vx: number
  vy: number
  x: number
  y: number
}

const GRAINS = 520
const HAZE_SLICES = 34
const BASE_RADIUS = 2.5
const TOP_RADIUS = 34
const BUILD_MS = 1500
const LIFE_MS = 8200
const FADE_MS = 2100
const GRAVITY = 160

// Gaussian-ish puff tinted once, so the haze is a cheap stretched drawImage.
const makeHaze = (rgb: string): HTMLCanvasElement => {
  const size = 64
  const puff = document.createElement('canvas')
  puff.width = size
  puff.height = size
  const ctx = puff.getContext('2d')
  if (ctx === null) {
    return puff
  }
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, rgb.replace(')', ' / 100%)'))
  g.addColorStop(0.35, rgb.replace(')', ' / 70%)'))
  g.addColorStop(0.7, rgb.replace(')', ' / 22%)'))
  g.addColorStop(1, rgb.replace(')', ' / 0%)'))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return puff
}

export const spawnDustDevil = (
  desert: HTMLElement,
  onDone?: () => void
): void => {
  if (prefersReducedMotion()) {
    if (onDone) {
      queueMicrotask(onDone)
    }
    return
  }
  const canvas = document.createElement('canvas')
  canvas.className = 'lr-dust-devil'
  canvas.setAttribute('aria-hidden', 'true')
  desert.append(canvas)

  const ctx = canvas.getContext('2d')
  if (ctx === null) {
    canvas.remove()
    if (onDone) {
      onDone()
    }
    return
  }

  let width = 0
  let height = 0
  let ground = 0
  // Resizing a canvas resets its context, so the scale and caps are reapplied.
  const fit = (): void => {
    const dpr = pixelRatio()
    width = canvas.clientWidth
    height = canvas.clientHeight
    // Sits on the near ridge line of the footer desert.
    ground = height - 8
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.lineCap = 'round'
  }
  fit()
  const sizer = new ResizeObserver(fit)
  sizer.observe(canvas)

  const hazeDark = makeHaze(DARK)
  const hazeMid = makeHaze(MID)

  const dir = Math.sign(Math.random() - 0.5) || 1
  const startX = width * between(0.3, 0.7)
  const travel = dir * Math.min(width * 0.22, between(170, 280))
  const wander = between(0, TAU)
  const grains: Array<Grain> = Array.from({ length: GRAINS }, () =>
    newGrain(true)
  )
  const debris: Array<Debris> = []
  let debrisClock = 0

  const start = performance.now()
  let last = start
  windUp()

  const frame = (now: number): void => {
    const elapsed = Math.max(0, now - start)
    const dt = clamp((now - last) / 1000, 0, 0.05)
    last = now
    const life = elapsed / LIFE_MS
    const grow = smooth(clamp01(elapsed / BUILD_MS))
    const fade = 1 - smooth(clamp01((elapsed - (LIFE_MS - FADE_MS)) / FADE_MS))
    const time = elapsed / 1000
    const strength = grow * fade

    const baseX =
      startX +
      travel * smooth(clamp01(life)) +
      Math.sin(time * 0.9 + wander) * 8
    // The column leans into its direction of travel and snakes as it climbs.
    const axis = (h: number): number =>
      baseX +
      dir * 18 * h * h +
      Math.sin(time * 1.5 + h * 3.2 + wander) * 10 * h
    // Collapse: the top unravels first, spreading outward as it dies.
    const radiusAt = (h: number): number =>
      (BASE_RADIUS + TOP_RADIUS * h ** 1.45) *
        (1 + (1 - fade) * (0.4 + h) * 1.7) +
      Math.sin(time * 2.2 + h * 8) * 2.2 * h

    ctx.clearRect(0, 0, width, height)

    // Body haze: stacked soft ellipses give the column volume between streaks.
    const sliceH = FUNNEL_HEIGHT / HAZE_SLICES
    for (let k = 0; k < HAZE_SLICES; k += 1) {
      const h = k / HAZE_SLICES
      if (h <= grow) {
        const r = radiusAt(h)
        const w = r * 2.5 + 7
        const tall = sliceH * 3 + r * 0.45
        const y = ground - h * FUNNEL_HEIGHT
        ctx.globalAlpha = (0.13 - h * 0.08) * topFade(h) * strength
        let haze = hazeMid
        if (h < 0.3) {
          haze = hazeDark
        }
        ctx.drawImage(haze, axis(h) - w / 2, y - tall / 2, w, tall)
      }
    }

    // Skirt of dust dragged along the ground at the base.
    for (let i = 0; i < 14; i += 1) {
      const a = time * 2.6 + i * 2.1
      const spread = 8 + ((i * 9.1 + time * 18) % 30)
      const w = 16 + spread * 0.9
      const x = baseX + Math.cos(a) * spread * 1.3
      ctx.globalAlpha = 0.1 * strength * (1 - spread / 42)
      ctx.drawImage(hazeMid, x - w / 2, ground - 6, w, 9)
    }

    drawGrains(ctx, grains, {
      axis,
      dt,
      ground,
      grow,
      radiusAt,
      strength,
    })

    // Grit flung outward off the base, arcing back down to the dirt.
    debrisClock += dt * 14 * strength
    while (debrisClock >= 1) {
      debrisClock -= 1
      const side = Math.sign(Math.random() - 0.5) || 1
      debris.push({
        age: 0,
        life: between(0.5, 0.95),
        vx: side * between(26, 70) + dir * 12,
        vy: -between(18, 58),
        x: baseX + side * between(2, 6),
        y: ground - between(2, 10),
      })
    }
    ctx.fillStyle = DARK
    for (let i = debris.length - 1; i >= 0; i -= 1) {
      const d = debris[i]
      d.age += dt
      d.vy += GRAVITY * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      if (d.age >= d.life || d.y > ground + 2) {
        debris.splice(i, 1)
      } else {
        ctx.globalAlpha = 0.65 * (1 - d.age / d.life)
        ctx.fillRect(d.x - 0.7, d.y - 0.7, 1.4, 1.4)
      }
    }
    ctx.globalAlpha = 1

    if (elapsed < LIFE_MS) {
      requestAnimationFrame(frame)
    } else {
      sizer.disconnect()
      canvas.remove()
      windDown()
      if (onDone) {
        onDone()
      }
    }
  }

  requestAnimationFrame(frame)
}
