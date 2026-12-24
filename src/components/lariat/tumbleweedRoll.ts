// Shared wind-driven tumbleweed. Pure physics: it computes a position and calls
// `render` each frame, so any page can draw the weed however it likes.
// `size` is the weed's diameter in px; everything scales from the 88px reference.
// `width` may be a getter so a roll tracks its stage through resizes.
import { TAU, between, clamp } from './math'
import type { Body } from './tumbleCollide'
import { collide } from './tumbleCollide'

export interface TumbleState {
  angle: number
  sx: number
  sy: number
  x: number
  y: number
}

interface TumbleOptions {
  // Runs instead of onEnd when the roll is cancelled; onEnd runs if omitted.
  onCancel?: () => void
  onEnd: () => void
  onImpact?: (x: number, strength: number) => void
  onStart?: () => void
  onTrail?: (x: number) => void
  plane?: Element
  render: (state: TumbleState) => void
  size: number
  width: number | (() => number)
}

const bodies = new Set<Body>()

const collideAll = (body: Body): void => {
  for (const other of bodies) {
    if (other !== body && other.plane === body.plane) {
      collide(body, other)
    }
  }
}

// Quiet spells broken by gusts that swell and die away; returns the gust's
// current strength, 0 between gusts. The first gust always blows at full force.
const createGusts = (): ((dt: number) => number) => {
  let gustIn = between(0.7, 1.5)
  let gustLen = 0
  let gustT = 0
  let gustG = 0
  let firstGust = true
  return (dt) => {
    gustIn -= dt
    if (gustIn <= 0 && gustT >= gustLen) {
      gustG = between(0.5, 1)
      if (firstGust) {
        gustG = 1
      }
      firstGust = false
      gustLen = between(1.3, 2.3)
      gustT = 0
      gustIn = gustLen + between(1.2, 3.4)
    }
    if (gustT >= gustLen) {
      return 0
    }
    gustT += dt
    return gustG * Math.sin(Math.PI * Math.min(1, gustT / gustLen)) ** 2
  }
}

const widthReader = (width: number | (() => number)): (() => number) => {
  if (typeof width === 'function') {
    return width
  }
  return () => width
}

export const rollTumbleweed = ({
  onCancel,
  onEnd,
  onImpact,
  onStart,
  onTrail,
  plane,
  render,
  size: s,
  width,
}: TumbleOptions): (() => void) => {
  // Deferred, so callers have their cancel handle before onEnd can run.
  if (!Number.isFinite(s) || s <= 0) {
    queueMicrotask(onEnd)
    return (): void => {
      // Nothing started, so there's nothing to cancel.
    }
  }
  const stageWidth = widthReader(width)
  const radius = s / 2
  const k = s / 88
  const gravity = 900 * k
  const airDrag = 2.4
  let angle = between(0, TAU)
  let spinV = 0
  let t = between(0, 10)
  const gustAt = createGusts()
  let bump = 0.4
  let squashT = 1
  let squashAmt = 0
  let trail = 0
  let last = performance.now()
  let frame = 0
  let finished = false
  // A function, so the check after callbacks isn't narrowed away.
  const isFinished = (): boolean => finished

  const body: Body = {
    k,
    mass: k * k,
    onBump: (hitX, strength) => {
      squashT = 0
      squashAmt = Math.min(0.14, strength * 0.14)
      if (onImpact) {
        onImpact(hitX, strength * 0.65)
      }
    },
    plane: plane ?? null,
    radius,
    vx: between(95, 145) * k,
    vy: 0,
    x: -s - 20,
    y: 0,
  }
  if (plane) {
    bodies.add(body)
  }

  const finish = (cleanup: () => void): void => {
    if (finished) {
      return
    }
    finished = true
    bodies.delete(body)
    cancelAnimationFrame(frame)
    cleanup()
  }

  const step = (now: number): void => {
    if (finished) {
      return
    }
    const dt = clamp((now - last) / 1000, 0, 0.033)
    last = now
    t += dt

    const gust = gustAt(dt)
    const turbulence = 18 * Math.sin(t * 3.1) + 10 * Math.sin(t * 7.3 + 1)
    const windX = (110 + 280 * gust + turbulence) * k
    const windY = 480 * gust * k

    const airborne = body.y > 0 || body.vy > 0 || windY * airDrag > gravity
    let windGrip = 0.9
    if (airborne) {
      windGrip = 1.1
    }
    body.vx += (windX - body.vx) * Math.min(1, windGrip * dt)

    if (airborne) {
      body.vy += ((windY - body.vy) * airDrag - gravity) * dt
    } else {
      bump -= dt
      if (bump <= 0) {
        body.vy = between(50, 110) * k * Math.min(1, body.vx / (150 * k))
        bump = between(0.25, 0.85)
      }
    }

    body.y += body.vy * dt
    if (body.y < 0) {
      const impact = -body.vy
      body.y = 0
      body.vy = 0
      if (impact > 90 * k) {
        body.vy = impact * 0.28
      }
      if (impact > 140 * k) {
        squashT = 0
        squashAmt = Math.min(0.14, impact / (4200 * k))
        if (onImpact) {
          onImpact(body.x + radius, Math.min(1, impact / (600 * k)))
        }
      }
    }

    body.x += body.vx * dt
    collideAll(body)

    if (body.y <= 0) {
      spinV = body.vx / radius
    } else {
      spinV *= 1 - 0.3 * dt
    }
    angle += spinV * dt

    if (body.y <= 0) {
      trail -= dt
      if (trail <= 0) {
        if (onTrail) {
          onTrail(body.x + s * 0.3)
        }
        trail = between(0.18, 0.38)
      }
    }

    // An impact or trail callback may have cancelled this roll.
    if (isFinished()) {
      return
    }
    squashT = Math.min(1, squashT + dt * 7)
    const sq = squashAmt * Math.sin(squashT * Math.PI) * (1 - squashT * 0.4)
    render({ angle, sx: 1 + sq, sy: 1 - sq, x: body.x, y: body.y })

    if (body.x < stageWidth() + s) {
      frame = requestAnimationFrame(step)
    } else {
      finish(onEnd)
    }
  }

  if (onStart) {
    onStart()
  }
  render({ angle, sx: 1, sy: 1, x: body.x, y: body.y })
  frame = requestAnimationFrame(step)

  return (): void => {
    finish(onCancel ?? onEnd)
  }
}
