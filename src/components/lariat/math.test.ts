import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import {
  TAU,
  between,
  clamp,
  clamp01,
  easeOutCubic,
  panFor,
  pixelRatio,
  prefersReducedMotion,
  smooth,
  wrap,
} from './math'

describe('between', () => {
  it('maps Math.random onto [min, max)', () => {
    const random = vi.spyOn(Math, 'random')
    onTestFinished(() => {
      random.mockRestore()
    })
    random.mockReturnValue(0)
    expect(between(4, 10)).toBe(4)
    random.mockReturnValue(0.5)
    expect(between(4, 10)).toBe(7)
    random.mockReturnValue(0.999)
    expect(between(-2, 2)).toBeCloseTo(1.996)
  })
})

describe('clamp', () => {
  it('passes values inside the range through', () => {
    expect(clamp(3, 0, 5)).toBe(3)
  })

  it('pins values at and beyond the edges', () => {
    expect(clamp(0, 0, 5)).toBe(0)
    expect(clamp(5, 0, 5)).toBe(5)
    expect(clamp(-1, 0, 5)).toBe(0)
    expect(clamp(9, 0, 5)).toBe(5)
  })

  it('clamp01 limits to the unit interval', () => {
    expect(clamp01(-0.5)).toBe(0)
    expect(clamp01(0.25)).toBe(0.25)
    expect(clamp01(1.5)).toBe(1)
  })
})

describe('panFor', () => {
  it('is centered for a zero or negative width', () => {
    expect(panFor(50, 0)).toBe(0)
    expect(panFor(50, -100)).toBe(0)
  })

  it('maps the stage edges and middle to -1, 1, and 0', () => {
    expect(panFor(0, 200)).toBe(-1)
    expect(panFor(100, 200)).toBe(0)
    expect(panFor(200, 200)).toBe(1)
  })

  it('clamps points outside the stage', () => {
    expect(panFor(-80, 200)).toBe(-1)
    expect(panFor(900, 200)).toBe(1)
  })
})

describe('easeOutCubic', () => {
  it('starts at 0 and ends at 1', () => {
    expect(easeOutCubic(0)).toBe(0)
    expect(easeOutCubic(1)).toBe(1)
  })
})

describe('smooth', () => {
  it('eases in and out around the midpoint', () => {
    expect(smooth(0)).toBe(0)
    expect(smooth(0.25)).toBe(0.15625)
    expect(smooth(0.5)).toBe(0.5)
    expect(smooth(1)).toBe(1)
  })
})

describe('wrap', () => {
  it('keeps angles already in (-π, π]', () => {
    expect(wrap(1)).toBeCloseTo(1)
    expect(wrap(-1)).toBeCloseTo(-1)
  })

  it('folds whole turns away', () => {
    expect(wrap(TAU + 0.5)).toBeCloseTo(0.5)
    expect(wrap(-TAU - 0.5)).toBeCloseTo(-0.5)
    expect(wrap(Math.PI + 0.25)).toBeCloseTo(-Math.PI + 0.25)
  })
})

describe('prefersReducedMotion', () => {
  it('reads the reduced-motion media query', () => {
    onTestFinished(() => {
      vi.unstubAllGlobals()
    })
    const matchMedia = vi.fn<(query: string) => { matches: boolean }>(() => ({
      matches: true,
    }))
    vi.stubGlobal('matchMedia', matchMedia)
    expect(prefersReducedMotion()).toBe(true)
    expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)')
    matchMedia.mockReturnValue({ matches: false })
    expect(prefersReducedMotion()).toBe(false)
  })
})

describe('pixelRatio', () => {
  it('caps the device pixel ratio at 2 and defaults to 1', () => {
    onTestFinished(() => {
      vi.unstubAllGlobals()
    })
    vi.stubGlobal('devicePixelRatio', 1.5)
    expect(pixelRatio()).toBe(1.5)
    vi.stubGlobal('devicePixelRatio', 3)
    expect(pixelRatio()).toBe(2)
    vi.stubGlobal('devicePixelRatio', 0)
    expect(pixelRatio()).toBe(1)
  })
})
