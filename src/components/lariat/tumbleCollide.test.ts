import { describe, expect, it, vi } from 'vite-plus/test'

import type { Body } from './tumbleCollide'
import { collide } from './tumbleCollide'

const body = (overrides: Partial<Body>): Body => ({
  k: 1,
  mass: 1,
  onBump: vi.fn<Body['onBump']>(),
  plane: null,
  radius: 40,
  vx: 0,
  vy: 0,
  x: 0,
  y: 50,
  ...overrides,
})

const centerGap = (a: Body, b: Body): number =>
  Math.hypot(
    b.x + b.radius - (a.x + a.radius),
    b.y + b.radius - (a.y + a.radius)
  )

describe('collide', () => {
  it('ignores weeds that are not touching', () => {
    const a = body({ vx: 100 })
    const b = body({ x: 200 })
    collide(a, b)
    expect(a.vx).toBe(100)
    expect(b.vx).toBe(0)
  })

  it('pushes overlapping weeds apart to the contact distance', () => {
    const a = body({})
    const b = body({ mass: 2, x: 30 })
    collide(a, b)
    expect(centerGap(a, b)).toBeCloseTo((a.radius + b.radius) * 0.88)
  })

  it('conserves horizontal momentum and bumps both on a hard hit', () => {
    const a = body({ vx: 220 })
    const b = body({ mass: 2.5, radius: 60, vx: -40, x: 60 })
    const before = a.mass * a.vx + b.mass * b.vx
    collide(a, b)
    expect(a.mass * a.vx + b.mass * b.vx).toBeCloseTo(before)
    expect(a.vx).toBeLessThan(220)
    expect(b.vx).toBeGreaterThan(-40)
    expect(a.onBump).toHaveBeenCalledOnce()
    expect(b.onBump).toHaveBeenCalledOnce()
  })

  it('leaves velocities alone once the weeds are separating', () => {
    const a = body({ vx: -50 })
    const b = body({ vx: 50, x: 30 })
    collide(a, b)
    expect(a.vx).toBe(-50)
    expect(b.vx).toBe(50)
    expect(a.onBump).not.toHaveBeenCalled()
  })

  it('ignores weeds stacked exactly on top of each other', () => {
    const a = body({ vx: 80 })
    const b = body({})
    collide(a, b)
    expect(a.vx).toBe(80)
    expect(a.x).toBe(0)
  })

  it('only bumps a weed when the hit is hard for its size', () => {
    const a = body({ k: 10, vx: 100 })
    const b = body({ x: 30 })
    collide(a, b)
    expect(a.onBump).not.toHaveBeenCalled()
    expect(b.onBump).toHaveBeenCalledOnce()

    const c = body({ vx: 100 })
    const d = body({ k: 10, x: 30 })
    collide(c, d)
    expect(c.onBump).toHaveBeenCalledOnce()
    expect(d.onBump).not.toHaveBeenCalled()
  })

  it('caps the bump strength on a very hard hit', () => {
    const a = body({ vx: 2000 })
    const b = body({ k: 10, x: 30 })
    collide(a, b)
    expect(a.onBump).toHaveBeenCalledWith(expect.any(Number), 0.85)
    expect(b.onBump).toHaveBeenCalledWith(expect.any(Number), 2000 / 4200)
  })
})
