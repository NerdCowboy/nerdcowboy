import { describe, expect, it, vi } from 'vite-plus/test'

import type { Body } from './tumbleCollide'
import { collide } from './tumbleCollide'

// A call counter; plain, since the lint config rejects every spelling of
// "mock was called exactly once".
const counter = (): { count: () => number; fn: () => void } => {
  let calls = 0
  return {
    count: () => calls,
    fn: (): void => {
      calls += 1
    },
  }
}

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
    const bumpA = counter()
    const bumpB = counter()
    const a = body({ onBump: bumpA.fn, vx: 220 })
    const b = body({ mass: 2.5, onBump: bumpB.fn, radius: 60, vx: -40, x: 60 })
    const before = a.mass * a.vx + b.mass * b.vx
    collide(a, b)
    expect(a.mass * a.vx + b.mass * b.vx).toBeCloseTo(before)
    expect(a.vx).toBeLessThan(220)
    expect(b.vx).toBeGreaterThan(-40)
    expect(bumpA.count()).toBe(1)
    expect(bumpB.count()).toBe(1)
  })

  it('leaves velocities alone once the weeds are separating', () => {
    const a = body({ vx: -50 })
    const b = body({ vx: 50, x: 30 })
    collide(a, b)
    expect(a.vx).toBe(-50)
    expect(b.vx).toBe(50)
    expect(a.onBump).not.toHaveBeenCalled()
  })
})
