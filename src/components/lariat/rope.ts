import { onRelayout } from './dom'
import { easeOutCubic, prefersReducedMotion } from './math'

const SVG_NS = 'http://www.w3.org/2000/svg'
export const ROPE_WIDTH = 5
// Lay of the rope's strands relative to its run.
const TWIST = (58 * Math.PI) / 180

export const el = <K extends keyof SVGElementTagNameMap>(
  name: K,
  attrs: Record<string, string | number>
): SVGElementTagNameMap[K] => {
  const node = document.createElementNS(SVG_NS, name)
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, String(value))
  }
  return node
}

export interface Pt {
  x: number
  y: number
}

export const buildFromPoints = (
  pts: Array<Pt>,
  width: number
): { pathD: string; strandD: string } => {
  if (pts.length < 2) {
    return { pathD: '', strandD: '' }
  }
  const half = width / 2 / Math.sin(TWIST)
  let pathD = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
  let strandD = ''
  let carry = 0

  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1]
    const b = pts[i]
    pathD += `L${b.x.toFixed(1)} ${b.y.toFixed(1)}`
    const dx = b.x - a.x
    const dy = b.y - a.y
    const seg = Math.hypot(dx, dy)
    if (seg >= 0.01) {
      const ang = Math.atan2(dy, dx) + TWIST
      const sx = Math.cos(ang) * half
      const sy = Math.sin(ang) * half
      let d = carry
      while (d <= seg) {
        const t = d / seg
        const px = a.x + dx * t
        const py = a.y + dy * t
        strandD += `M${(px - sx).toFixed(1)} ${(py - sy).toFixed(1)}L${(px + sx).toFixed(1)} ${(py + sy).toFixed(1)}`
        d += 3.1
      }
      carry = d - seg
    }
  }
  return { pathD, strandD }
}

// Points every 3px along `d`, measured on a throwaway path inside `svg`.
const samplePath = (svg: SVGSVGElement, d: string): Array<Pt> => {
  const probe = el('path', {
    class: 'rope-base',
    d,
    'stroke-width': ROPE_WIDTH,
  })
  svg.append(probe)
  const length = probe.getTotalLength()
  const pts: Array<Pt> = []
  for (let s = 0; s <= length; s += 3) {
    const p = probe.getPointAtLength(s)
    pts.push({ x: p.x, y: p.y })
  }
  probe.remove()
  return pts
}

export interface RopeGroup {
  basePath: SVGPathElement
  group: SVGGElement
  sheenPath: SVGPathElement
  strandPath: SVGPathElement
}

// Base, twisted strands, and a sheen highlight, filled in later via setRope.
export const buildRopeGroup = (): RopeGroup => {
  const basePath = el('path', {
    class: 'rope-base',
    'stroke-width': ROPE_WIDTH,
  })
  const strandPath = el('path', { class: 'rope-strands' })
  const sheenPath = el('path', {
    class: 'rope-sheen',
    'stroke-width': ROPE_WIDTH * 0.22,
    transform: 'translate(-0.5 -0.9)',
  })
  const group = el('g', { class: 'rope-group' })
  group.append(basePath, strandPath, sheenPath)
  return { basePath, group, sheenPath, strandPath }
}

export const setRope = (
  rope: Omit<RopeGroup, 'group'>,
  { pathD, strandD }: { pathD: string; strandD: string }
): void => {
  rope.basePath.setAttribute('d', pathD)
  rope.strandPath.setAttribute('d', strandD)
  rope.sheenPath.setAttribute('d', pathD)
}

const drawStaticRope = (svg: SVGSVGElement, d: string): void => {
  svg.replaceChildren()
  const { strandD } = buildFromPoints(samplePath(svg, d), ROPE_WIDTH)
  const rope = buildRopeGroup()
  setRope(rope, { pathD: d, strandD })
  svg.append(rope.group)
}

export const honda = (x: number, y: number): SVGGElement => {
  const g = el('g', { transform: `translate(${x} ${y})` })
  g.append(
    el('ellipse', {
      class: 'rope-base',
      cx: 0,
      cy: 0,
      rx: 9,
      ry: 6,
      'stroke-width': ROPE_WIDTH - 0.5,
    }),
    el('ellipse', {
      class: 'rope-wrap',
      cx: 0,
      cy: 0,
      rx: 9,
      ry: 6,
      'stroke-width': ROPE_WIDTH - 0.5,
    })
  )
  return g
}

interface DividerState {
  observer: IntersectionObserver | null
  played: boolean
  raf: number
  sizer: ResizeObserver | null
  width: number
}

const dividerStates = new WeakMap<SVGSVGElement, DividerState>()

const dividerPath = (w: number): string => {
  const y = 34
  const cx = w * 0.5
  const wave = (x0: number, x1: number, phase: number): string => {
    const steps = 40
    let seg = ''
    for (let i = 1; i <= steps; i += 1) {
      const u = i / steps
      const x = x0 + (x1 - x0) * u
      const env = Math.sin(u * Math.PI)
      const dy =
        (Math.sin(u * 10 + phase) * 3.2 +
          Math.sin(u * 4.5 + phase * 1.7) * 2.6) *
        env
      seg += `L${x.toFixed(1)} ${(y + dy).toFixed(1)}`
    }
    return seg
  }
  return `M0 ${y}${wave(0, cx - 70, 0.4)}C${cx - 20} ${y} ${cx + 30} ${y - 4} ${cx + 22} ${y - 20}C${cx + 14} ${y - 34} ${cx - 16} ${y - 30} ${cx - 14} ${y - 14}C${cx - 12} ${y + 2} ${cx + 30} ${y} ${cx + 70} ${y}${wave(cx + 70, w, 2.1)}`
}

const stopWatching = (state: DividerState): void => {
  if (state.observer) {
    state.observer.disconnect()
  }
  state.observer = null
  if (state.sizer) {
    state.sizer.disconnect()
  }
  state.sizer = null
}

const layoutDivider = (svg: SVGSVGElement): void => {
  const state = dividerStates.get(svg) ?? {
    observer: null,
    played: false,
    raf: 0,
    sizer: null,
    width: 0,
  }
  dividerStates.set(svg, state)
  const w = svg.getBoundingClientRect().width
  if (w > 0 && w === state.width) {
    return
  }
  cancelAnimationFrame(state.raf)
  stopWatching(state)

  // Hidden dividers measure 0; lay out again once they get a width.
  if (w <= 0) {
    state.sizer = new ResizeObserver(() => {
      if (svg.getBoundingClientRect().width > 0) {
        layoutDivider(svg)
      }
    })
    state.sizer.observe(svg)
    return
  }
  state.width = w
  svg.setAttribute('viewBox', `0 0 ${w} 56`)
  const d = dividerPath(w)

  if (prefersReducedMotion() || state.played) {
    svg.style.opacity = '1'
    drawStaticRope(svg, d)
    return
  }

  svg.replaceChildren()
  const restPts = samplePath(svg, d)
  const rope = buildRopeGroup()
  svg.append(rope.group)
  svg.style.opacity = '0'

  const renderFrame = (prog: number): void => {
    const drawT = easeOutCubic(Math.min(1, prog / 0.82))
    const count = Math.max(2, Math.round(drawT * restPts.length))
    const whipAmp = (1 - prog) ** 1.5 * 18
    const pts: Array<Pt> = []
    for (let i = 0; i < count; i += 1) {
      const pt = restPts[i]
      const s = i / Math.max(1, count - 1)
      const env = Math.sin(s * Math.PI)
      const waveY = Math.sin(s * 10 - prog * 13) * whipAmp * env
      pts.push({ x: pt.x, y: pt.y + waveY })
    }
    setRope(rope, buildFromPoints(pts, ROPE_WIDTH))
  }

  const play = (): void => {
    if (state.played) {
      return
    }
    state.played = true
    stopWatching(state)
    svg.style.opacity = '1'
    const duration = 950
    const startTime = performance.now()
    const tick = (now: number): void => {
      const prog = Math.min(1, (now - startTime) / duration)
      if (prog < 1) {
        renderFrame(prog)
        state.raf = requestAnimationFrame(tick)
      } else {
        drawStaticRope(svg, d)
      }
    }
    state.raf = requestAnimationFrame(tick)
  }

  state.observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        play()
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.2 }
  )
  state.observer.observe(svg)
}

export const initDividers = (): void => {
  onRelayout(() => {
    for (const svg of document.querySelectorAll<SVGSVGElement>('.lr-divider')) {
      layoutDivider(svg)
    }
  })
}
