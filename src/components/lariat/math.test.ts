import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { between, clamp, clamp01, easeOutCubic, panFor } from './math'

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
