import { between, clamp01, smooth } from './math'

export interface Grain {
  angle: number
  height: number
  rise: number
  size: number
  speck: boolean
  spin: number
  tint: number
}

export const FUNNEL_HEIGHT = 132
export const DARK = 'rgb(112 80 52)'
export const MID = 'rgb(146 112 78)'
const LIGHT = 'rgb(184 152 112)'
// Grains sharing a tone and a rounded alpha and width go out in one stroke.
const ALPHA_STEP = 0.04
const WIDTH_STEP = 0.4

// The column thins out over its top 30%.
export const topFade = (h: number): number =>
  1 - smooth(clamp01((h - 0.7) / 0.3))

export const newGrain = (fresh: boolean): Grain => {
  let height = Math.random() ** 1.5
  if (!fresh) {
    height = Math.random() * 0.05
  }
  return {
    angle: Math.random() * Math.PI * 2,
    height,
    rise: between(0.08, 0.19),
    size: between(0.6, 1.4),
    speck: Math.random() < 0.22,
    spin: between(0.75, 1.25),
    tint: Math.random(),
  }
}

const toneFor = (h: number, tint: number): string => {
  if (h < 0.4 && tint < 0.5) {
    return DARK
  }
  if (tint > 0.72) {
    return LIGHT
  }
  return MID
}

interface Batch {
  alpha: number
  path: Path2D
  tone: string
  width: number
}

const batchFor = (
  batches: Map<string, Batch>,
  { alpha, tone, width }: Omit<Batch, 'path'>
): Path2D => {
  const a = Math.round(alpha / ALPHA_STEP)
  const w = Math.max(1, Math.round(width / WIDTH_STEP))
  const key = `${tone}|${a}|${w}`
  let batch = batches.get(key)
  if (!batch) {
    batch = {
      alpha: a * ALPHA_STEP,
      path: new Path2D(),
      tone,
      width: w * WIDTH_STEP,
    }
    batches.set(key, batch)
  }
  return batch.path
}

type GrainCanvas = Pick<
  CanvasRenderingContext2D,
  'fillStyle' | 'globalAlpha' | 'lineWidth' | 'strokeStyle'
> & {
  fill: (path: Path2D) => void
  stroke: (path: Path2D) => void
}

const flush = (
  ctx: GrainCanvas,
  strokes: Map<string, Batch>,
  specks: Map<string, Batch>
): void => {
  for (const { alpha, path, tone, width } of strokes.values()) {
    ctx.globalAlpha = alpha
    ctx.strokeStyle = tone
    ctx.lineWidth = width
    ctx.stroke(path)
  }
  ctx.fillStyle = DARK
  for (const { alpha, path } of specks.values()) {
    ctx.globalAlpha = alpha
    ctx.fill(path)
  }
}

interface Column {
  axis: (h: number) => number
  dt: number
  ground: number
  grow: number
  radiusAt: (h: number) => number
  strength: number
}

// Orbiting grains, drawn as short arcs trailing their motion.
export const drawGrains = (
  ctx: GrainCanvas,
  grains: Array<Grain>,
  { axis, dt, ground, grow, radiusAt, strength }: Column
): void => {
  const strokes = new Map<string, Batch>()
  const specks = new Map<string, Batch>()
  for (const g of grains) {
    g.height += g.rise * dt * (0.55 + g.height)
    if (g.height > 1) {
      Object.assign(g, newGrain(false))
    }
    const h = g.height
    const omega = g.spin * (12 - 7.5 * h)
    g.angle += dt * omega
    if (h <= grow) {
      const r = radiusAt(h)
      const cx = axis(h)
      const cy = ground - h * FUNNEL_HEIGHT
      const squash = 0.17
      const trail = Math.min(1.3, omega * 0.075)
      const a0 = g.angle - trail
      const am = g.angle - trail / 2
      const front = Math.sin(g.angle)
      const depth = 0.5 + 0.5 * (front * 0.5 + 0.5)

      const path = batchFor(strokes, {
        alpha: (0.55 - h * 0.3) * depth * topFade(h) * strength,
        tone: toneFor(h, g.tint),
        width: (0.55 + h * 1.9) * g.size,
      })
      path.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r * squash)
      path.quadraticCurveTo(
        cx + (Math.cos(am) * r) / Math.cos(trail / 2),
        cy + ((Math.sin(am) * r) / Math.cos(trail / 2)) * squash,
        cx + Math.cos(g.angle) * r,
        cy + front * r * squash
      )

      if (g.speck && front > 0) {
        batchFor(specks, {
          alpha: 0.7 * topFade(h) * strength,
          tone: DARK,
          width: 1,
        }).rect(
          cx + Math.cos(g.angle) * r - 0.6,
          cy + front * r * squash - 0.6,
          1.2,
          1.2
        )
      }
    }
  }
  flush(ctx, strokes, specks)
}
