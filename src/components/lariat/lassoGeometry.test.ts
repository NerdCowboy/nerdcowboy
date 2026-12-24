// @vitest-environment happy-dom
import { describe, expect, it } from 'vite-plus/test'

import {
  applyRopePoints,
  buildLassoSvg,
  buildSpokePoints,
  measureLasso,
} from './lassoGeometry'

const PORTRAIT = 330

const measure = (narrow: boolean): ReturnType<typeof measureLasso> =>
  measureLasso({
    logosRect: { top: 560 },
    narrow,
    portraitHeight: PORTRAIT,
    portraitRect: { height: 345, left: 520, top: 90, width: 345 },
    portraitWidth: PORTRAIT,
    zoneRect: { height: 640, left: 40, top: 20, width: 1100 },
  })

describe('buildSpokePoints', () => {
  const h = { x: 400, y: 120 }
  const pts = buildSpokePoints({
    flyE: 1,
    h,
    land: 250,
    prog: 1,
    startX: 0,
    whipAmp: 0,
    y0: 300,
  })

  it('samples 120 points', () => {
    expect(pts).toHaveLength(120)
  })

  it('starts at the tail and runs up to the honda', () => {
    expect(pts[0]).toStrictEqual({ x: 0, y: 300 })
    const [last] = pts.slice(-1)
    // The last sample sits one step short of the honda.
    expect(Math.hypot(last.x - h.x, last.y - h.y)).toBeLessThan(8)
  })
})

describe('measureLasso', () => {
  it('builds a closed loop that starts at the honda', () => {
    const geo = measure(false)
    const [first] = geo.restLoop
    expect(geo.restH).toStrictEqual(first)
    // The loop runs a little past a full turn so its ends overlap.
    const closest = Math.min(
      ...geo.restLoop
        .slice(-10)
        .map((pt) => Math.hypot(pt.x - first.x, pt.y - first.y))
    )
    expect(closest).toBeLessThan(15)
  })

  it.each([false, true])(
    'pinches on the portrait edge (narrow: %s)',
    (narrow) => {
      const { pinchX, pinchY } = measure(narrow)
      const toEdge = Math.min(
        Math.abs(pinchX),
        Math.abs(pinchX - PORTRAIT),
        Math.abs(pinchY),
        Math.abs(pinchY - PORTRAIT)
      )
      expect(toEdge).toBeLessThan(0.01)
      // Within the portrait's bounds on both axes.
      expect(Math.abs(pinchX - PORTRAIT / 2)).toBeLessThan(PORTRAIT / 2 + 0.01)
      expect(Math.abs(pinchY - PORTRAIT / 2)).toBeLessThan(PORTRAIT / 2 + 0.01)
    }
  )

  it('trails the narrow-layout tail in from off-screen left', () => {
    expect(measure(true).spokeStartX).toBe(-52)
    expect(measure(false).y0).toBe(540)
  })
})

const newSvg = (): SVGSVGElement =>
  document.createElementNS('http://www.w3.org/2000/svg', 'svg')

describe('buildLassoSvg', () => {
  it('tucks the rope behind the portrait inside a wedge around the pinch', () => {
    const geo = measure(false)
    const svg = newSvg()
    const { tuckPoly } = buildLassoSvg(svg, geo)
    const [wedge] = svg.querySelectorAll('defs clipPath')
    const [mask] = svg.querySelectorAll('defs mask')
    expect(tuckPoly.getAttribute('points')).toBe(
      geo.corners.map((c) => `${c.x},${c.y}`).join(' ')
    )
    expect(tuckPoly.getAttribute('clip-path')).toBe(`url(#${wedge.id})`)
    expect(tuckPoly.parentNode).toBe(mask)
  })

  it('builds the rope with its honda at the loop start', () => {
    const geo = measure(false)
    const svg = newSvg()
    const { basePath, knotGroup, sheenPath, strandPath } = buildLassoSvg(
      svg,
      geo
    )
    const [group] = svg.querySelectorAll('g > g.rope-group')
    expect([...group.children]).toStrictEqual([
      basePath,
      strandPath,
      sheenPath,
      knotGroup,
    ])
    expect(knotGroup.getAttribute('transform')).toBe(
      `translate(${geo.restH.x} ${geo.restH.y})`
    )
  })

  it('replaces the previous lasso with freshly numbered defs', () => {
    const geo = measure(true)
    const svg = newSvg()
    buildLassoSvg(svg, geo)
    const [first] = svg.querySelectorAll('clipPath')
    buildLassoSvg(svg, geo)
    expect(svg.querySelectorAll('defs')).toHaveLength(1)
    const [second] = svg.querySelectorAll('clipPath')
    expect(second.id).not.toBe(first.id)
  })
})

describe('applyRopePoints', () => {
  it('draws the rope and turns the honda toward the loop', () => {
    const nodes = buildLassoSvg(newSvg(), measure(false))
    const loop = [
      { x: 10, y: 20 },
      { x: 12, y: 22 },
      { x: 20, y: 30 },
    ]
    applyRopePoints(nodes, [{ x: 0, y: 20 }, ...loop], loop)
    expect(nodes.basePath.getAttribute('d')).toBe(
      'M0.0 20.0L10.0 20.0L12.0 22.0L20.0 30.0'
    )
    expect(nodes.sheenPath.getAttribute('d')).toBe(
      nodes.basePath.getAttribute('d')
    )
    expect(nodes.strandPath.getAttribute('d')).toMatch(/^M/u)
    expect(nodes.knotGroup.getAttribute('transform')).toBe(
      'translate(10.0 20.0) rotate(45.0)'
    )
  })
})
