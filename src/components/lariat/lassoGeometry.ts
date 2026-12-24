import { nextId } from './ids'
import { TAU, wrap } from './math'
import type { Pt, RopeGroup } from './rope'
import {
  ROPE_WIDTH,
  buildFromPoints,
  buildRopeGroup,
  el,
  honda,
  setRope,
} from './rope'

export const PHOTO_ROTATION = -3
const squarish = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.55

export interface LassoGeometry {
  corners: Array<Pt>
  cx: number
  cy: number
  dipAngle: number
  land: number
  pcx: number
  pcy: number
  pinchDepth: number
  pinchX: number
  pinchY: number
  restH: Pt
  restLoop: Array<Pt>
  restSpoke: Array<Pt>
  spokeStartX: number
  y0: number
}

interface SpokeConfig {
  flyE: number
  h: Pt
  land: number
  prog: number
  startX: number
  whipAmp: number
  y0: number
}

export const buildSpokePoints = ({
  flyE,
  h,
  land,
  prog,
  startX,
  whipAmp,
  y0,
}: SpokeConfig): Array<Pt> => {
  const spokeSteps = 120
  const spokePts: Array<Pt> = []
  const c2x = h.x - 30
  const c2y = h.y + 40
  const p0x = land * (0.35 + 0.65 * flyE)

  for (let i = 0; i < spokeSteps; i += 1) {
    const s = i / spokeSteps
    const env = Math.sin(s * Math.PI)
    const wave = Math.sin(s * 9 - prog * 14) * whipAmp * env
    if (s < 0.72) {
      const u = s / 0.72
      const slack =
        Math.sin(u * 13 + 0.5) * 4.5 +
        Math.sin(u * 5.5 + 1.7) * 4 +
        Math.sin(u * 29 + 0.3) * 1.1
      const by =
        y0 +
        slack * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5) * (1 - u ** 6)
      spokePts.push({ x: startX + u * (p0x - startX), y: by + wave })
    } else {
      const u = (s - 0.72) / 0.28
      const inv = 1 - u
      const bx =
        inv ** 3 * p0x +
        3 * inv ** 2 * u * (p0x + 80) +
        3 * inv * u ** 2 * c2x +
        u ** 3 * h.x
      const by =
        inv ** 3 * y0 +
        3 * inv ** 2 * u * y0 +
        3 * inv * u ** 2 * c2y +
        u ** 3 * h.y
      spokePts.push({ x: bx, y: by + wave })
    }
  }
  return spokePts
}

type Box = Pick<DOMRect, 'height' | 'left' | 'top' | 'width'>

interface MeasureConfig {
  logosRect: Pick<DOMRect, 'top'>
  narrow: boolean
  portraitHeight: number
  portraitRect: Box
  portraitWidth: number
  zoneRect: Box
}

export const measureLasso = ({
  logosRect,
  narrow,
  portraitHeight: ht,
  portraitRect: p,
  portraitWidth: w,
  zoneRect: z,
}: MeasureConfig): LassoGeometry => {
  const baseRot = (PHOTO_ROTATION * Math.PI) / 180
  const pcx = p.left - z.left + p.width / 2
  const pcy = p.top - z.top + p.height / 2
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([sx, sy]) => {
    const x = (sx * w) / 2
    const y = (sy * ht) / 2
    return {
      x: pcx + x * Math.cos(baseRot) - y * Math.sin(baseRot),
      y: pcy + x * Math.sin(baseRot) + y * Math.cos(baseRot),
    }
  })

  const cx = pcx + w * 0.02
  const cy = pcy + ht * 0.04
  const rx = w / 2 + 40
  const ry = ht / 2 + 34
  const tilt = baseRot - (3 * Math.PI) / 180
  const start = (118 * Math.PI) / 180
  const dipScreen = (-14 * Math.PI) / 180
  const dipAt = dipScreen - tilt

  const shape = (
    u: number,
    dipVal: number
  ): { scale: number; x: number; y: number } => {
    const t = start + u
    const fromHonda = Math.min(u, TAU - u)
    const toDip = wrap(t - dipAt)
    const scale =
      1 +
      0.035 * Math.sin(2 * u + 0.7) +
      0.02 * Math.sin(3 * u + 1.9) +
      0.1 * Math.exp(-(fromHonda * fromHonda) / 0.07) +
      0.035 * (u / TAU) -
      dipVal * Math.exp(-(toDip * toDip) / 0.1)
    const x = squarish(Math.cos(t)) * rx * scale
    const y = squarish(Math.sin(t)) * ry * scale
    return {
      scale,
      x: cx + x * Math.cos(tilt) - y * Math.sin(tilt),
      y: cy + x * Math.sin(tilt) + y * Math.cos(tilt),
    }
  }

  const dipU = (wrap(dipAt - start) + TAU) % TAU
  const atDip = shape(dipU, 0)
  const dipReach = Math.hypot(atDip.x - pcx, atDip.y - pcy)
  const local = Math.atan2(atDip.y - pcy, atDip.x - pcx) - baseRot
  const edge = Math.min(
    w / 2 / Math.abs(Math.cos(local)),
    ht / 2 / Math.abs(Math.sin(local))
  )
  const pinchDepth = 13
  const dip = Math.max(
    0,
    atDip.scale * (1 - (edge - pinchDepth + 1.5) / dipReach)
  )
  const pinchX = w / 2 + Math.cos(local) * edge
  const pinchY = ht / 2 + Math.sin(local) * edge
  const dipAngle = Math.atan2(atDip.y - pcy, atDip.x - pcx)

  const steps = 140
  const restLoop: Array<Pt> = []
  for (let i = 0; i <= steps; i += 1) {
    const pt = shape((i / steps) * (TAU + 0.1), dip)
    restLoop.push({ x: pt.x, y: pt.y })
  }

  const [restH] = restLoop
  // Stacked layout: the logos sit far below the hero, so the tail trails in
  // from off-screen left just under the honda instead of along the logo row.
  let y0 = logosRect.top - z.top
  let land = Math.max(80, restH.x - 150)
  let spokeStartX = 0
  if (narrow) {
    y0 = restH.y + 12
    land = Math.max(0, restH.x - 40)
    spokeStartX = -z.left - 12
  }
  const restSpoke = buildSpokePoints({
    flyE: 1,
    h: restH,
    land,
    prog: 1,
    startX: spokeStartX,
    whipAmp: 0,
    y0,
  })

  return {
    corners,
    cx,
    cy,
    dipAngle,
    land,
    pcx,
    pcy,
    pinchDepth,
    pinchX,
    pinchY,
    restH,
    restLoop,
    restSpoke,
    spokeStartX,
    y0,
  }
}

export interface LassoSvgNodes extends Omit<RopeGroup, 'group'> {
  knotGroup: SVGGElement
  tuckPoly: SVGPolygonElement
}

export const buildLassoSvg = (
  svg: SVGSVGElement,
  geo: LassoGeometry
): LassoSvgNodes => {
  svg.replaceChildren()
  const id = nextId('lr-lasso')
  const defs = el('defs', {})
  const wedgeId = `${id}-wedge`
  const tuckId = `${id}-tuck`
  const spread = 0.7
  const far = 4000
  const wedge = el('clipPath', { clipPathUnits: 'userSpaceOnUse', id: wedgeId })
  wedge.append(
    el('path', {
      d: `M${geo.pcx} ${geo.pcy}L${geo.pcx + Math.cos(geo.dipAngle - spread) * far} ${geo.pcy + Math.sin(geo.dipAngle - spread) * far}L${geo.pcx + Math.cos(geo.dipAngle + spread) * far} ${geo.pcy + Math.sin(geo.dipAngle + spread) * far}Z`,
    })
  )
  const tuck = el('mask', { id: tuckId, maskUnits: 'userSpaceOnUse' })
  const tuckPoly = el('polygon', {
    'clip-path': `url(#${wedgeId})`,
    fill: '#000',
    points: geo.corners.map((c) => `${c.x},${c.y}`).join(' '),
  })
  tuck.append(
    el('rect', {
      fill: '#fff',
      height: 12_000,
      width: 12_000,
      x: -4000,
      y: -4000,
    }),
    tuckPoly
  )
  defs.append(wedge, tuck)
  svg.append(defs)

  const { basePath, group, sheenPath, strandPath } = buildRopeGroup()
  const knotGroup = honda(geo.restH.x, geo.restH.y)
  group.append(knotGroup)
  const wrapper = el('g', {})
  wrapper.append(group)
  svg.append(wrapper)
  return { basePath, knotGroup, sheenPath, strandPath, tuckPoly }
}

export const applyRopePoints = (
  nodes: LassoSvgNodes,
  allPts: Array<Pt>,
  loopPts: Array<Pt>
): void => {
  const [h, , after] = loopPts
  const hAng = Math.atan2(after.y - h.y, after.x - h.x)
  setRope(nodes, buildFromPoints(allPts, ROPE_WIDTH))
  nodes.knotGroup.setAttribute(
    'transform',
    `translate(${h.x.toFixed(1)} ${h.y.toFixed(1)}) rotate(${((hAng * 180) / Math.PI).toFixed(1)})`
  )
}
