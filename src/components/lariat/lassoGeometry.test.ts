import { describe, expect, it } from 'vite-plus/test'

import { buildSpokePoints, measureLasso } from './lassoGeometry'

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
