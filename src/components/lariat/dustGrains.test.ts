import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import type { Grain } from './dustGrains'
import {
  DARK,
  FUNNEL_HEIGHT,
  MID,
  drawGrains,
  newGrain,
  topFade,
} from './dustGrains'

type Op = [string, ...Array<number>]
type GrainCanvas = Parameters<typeof drawGrains>[0]

// Segments added to each batched path, keyed by the path.
const recorded = new Map<object, Array<Op>>()

const opsOf = (path: Path2D): Array<Op> => recorded.get(path) ?? []

class FakePath {
  private readonly ops: Array<Op> = []

  public constructor() {
    recorded.set(this, this.ops)
  }

  public moveTo(...point: Array<number>): void {
    this.ops.push(['moveTo', ...point])
  }

  public quadraticCurveTo(...points: Array<number>): void {
    this.ops.push(['quadraticCurveTo', ...points])
  }

  public rect(...box: Array<number>): void {
    this.ops.push(['rect', ...box])
  }
}

interface Paint {
  alpha: number
  ops: Array<Op>
  style: GrainCanvas['fillStyle']
}

const fakeCtx = (): {
  ctx: GrainCanvas
  fills: Array<Paint>
  strokes: Array<Paint>
} => {
  const fills: Array<Paint> = []
  const strokes: Array<Paint> = []
  const ctx: GrainCanvas = {
    fill: (path) => {
      fills.push({
        alpha: ctx.globalAlpha,
        ops: opsOf(path),
        style: ctx.fillStyle,
      })
    },
    fillStyle: '',
    globalAlpha: 1,
    lineWidth: 1,
    stroke: (path) => {
      strokes.push({
        alpha: ctx.globalAlpha,
        ops: opsOf(path),
        style: ctx.strokeStyle,
      })
    },
    strokeStyle: '',
  }
  vi.stubGlobal('Path2D', FakePath)
  onTestFinished(() => {
    vi.unstubAllGlobals()
  })
  return { ctx, fills, strokes }
}

const grain = (overrides: Partial<Grain>): Grain => ({
  angle: Math.PI / 2,
  height: 0.2,
  rise: 0,
  size: 1,
  speck: false,
  spin: 1,
  tint: 0.6,
  ...overrides,
})

const column = {
  axis: (): number => 100,
  dt: 0,
  ground: 200,
  grow: 1,
  radiusAt: (): number => 10,
  strength: 1,
}

const stubRandom = (value: number): void => {
  const random = vi.spyOn(Math, 'random').mockReturnValue(value)
  onTestFinished(() => {
    random.mockRestore()
  })
}

describe('topFade', () => {
  it('is solid up to 70% of the column and gone at the top', () => {
    expect(topFade(0.5)).toBe(1)
    expect(topFade(0.7)).toBe(1)
    expect(topFade(0.85)).toBeCloseTo(0.5)
    expect(topFade(1)).toBe(0)
  })
})

describe('newGrain', () => {
  it('scatters fresh grains up the column', () => {
    stubRandom(0.25)
    const g = newGrain(true)
    expect(g.height).toBeCloseTo(0.125)
    expect(g.speck).toBe(false)
    expect(g.rise).toBeCloseTo(0.1075)
  })

  it('respawns recycled grains at the base', () => {
    stubRandom(0.1)
    const g = newGrain(false)
    expect(g.height).toBeCloseTo(0.005)
    expect(g.speck).toBe(true)
  })
})

describe('drawGrains', () => {
  it('batches grains of the same tone into one stroke', () => {
    const { ctx, strokes } = fakeCtx()
    drawGrains(ctx, [grain({}), grain({})], column)
    expect(strokes).toHaveLength(1)
    expect(strokes[0].style).toBe(MID)
    expect(strokes[0].ops.filter(([op]) => op === 'moveTo')).toHaveLength(2)
  })

  it('tints low grains dark and some grains light', () => {
    const { ctx, strokes } = fakeCtx()
    drawGrains(
      ctx,
      [
        grain({ tint: 0.2 }),
        grain({ height: 0.6, tint: 0.2 }),
        grain({ tint: 0.9 }),
      ],
      column
    )
    expect(strokes.map(({ style }) => style)).toStrictEqual([
      DARK,
      MID,
      'rgb(184 152 112)',
    ])
  })

  it('draws an arc ending at the grain on the squashed orbit', () => {
    const { ctx, strokes } = fakeCtx()
    drawGrains(ctx, [grain({})], column)
    const [, curve] = strokes[0].ops
    const [x, y] = curve.slice(3)
    expect(x).toBeCloseTo(100)
    expect(y).toBeCloseTo(200 - 0.2 * FUNNEL_HEIGHT + 10 * 0.17)
  })

  it('skips grains above the grown column', () => {
    const { ctx, fills, strokes } = fakeCtx()
    drawGrains(ctx, [grain({ height: 0.8, speck: true })], {
      ...column,
      grow: 0.5,
    })
    expect(strokes).toHaveLength(0)
    expect(fills).toHaveLength(0)
  })

  it('draws specks only on the near side of the orbit', () => {
    const { ctx, fills } = fakeCtx()
    drawGrains(
      ctx,
      [grain({ speck: true }), grain({ angle: -Math.PI / 2, speck: true })],
      column
    )
    expect(fills).toHaveLength(1)
    expect(fills[0].style).toBe(DARK)
    expect(fills[0].alpha).toBeCloseTo(0.72)
    expect(fills[0].ops).toHaveLength(1)
  })

  it('climbs and spins grains, recycling any that leave the top', () => {
    const { ctx } = fakeCtx()
    stubRandom(0)
    const rising = grain({ rise: 0.5 })
    const leaving = grain({ height: 0.99, rise: 1 })
    drawGrains(ctx, [rising, leaving], { ...column, dt: 0.1 })
    expect(rising.height).toBeCloseTo(0.2 + 0.5 * 0.1 * 0.75)
    expect(rising.angle).toBeGreaterThan(Math.PI / 2)
    expect(leaving.height).toBe(0)
    expect(leaving.rise).toBeCloseTo(0.08)
  })
})
