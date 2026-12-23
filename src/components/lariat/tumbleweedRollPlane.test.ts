// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import type { Body } from './tumbleCollide'
import { collide } from './tumbleCollide'
import type { TumbleState } from './tumbleweedRoll'
import { rollTumbleweed } from './tumbleweedRoll'

vi.mock(import('./tumbleCollide'), () => ({ collide: vi.fn<typeof collide>() }))

type FrameFn = (now: number) => void

const stubFrames = (): Array<FrameFn> => {
  const frames: Array<FrameFn> = []
  vi.stubGlobal('requestAnimationFrame', (next: FrameFn) => frames.push(next))
  vi.stubGlobal('cancelAnimationFrame', vi.fn<() => void>())
  onTestFinished(() => {
    vi.unstubAllGlobals()
    vi.mocked(collide).mockClear()
  })
  return frames
}

const stepAll = (frames: Array<FrameFn>, now: number): void => {
  for (const frame of frames.splice(0)) {
    frame(now)
  }
}

const noop = (): void => {
  // Placeholder callback.
}

const roll = (
  extra: Partial<Parameters<typeof rollTumbleweed>[0]>
): (() => void) =>
  rollTumbleweed({
    onEnd: noop,
    render: noop,
    size: 88,
    width: 500,
    ...extra,
  })

const pairs = (): Array<[Body, Body]> =>
  vi.mocked(collide).mock.calls.map(([a, b]) => [a, b])

describe('rollTumbleweed on a shared plane', () => {
  it('collides only with live weeds on the same plane', () => {
    const frames = stubFrames()
    const here = document.createElement('div')
    const cancelFirst = roll({ plane: here })
    roll({ plane: here })
    roll({ plane: document.createElement('div') })
    roll({})
    stepAll(frames, performance.now() + 16)
    const calls = pairs()
    expect(calls).toHaveLength(2)
    for (const [a, b] of calls) {
      expect(a).not.toBe(b)
      expect(a.plane).toBe(here)
      expect(b.plane).toBe(here)
    }

    cancelFirst()
    vi.mocked(collide).mockClear()
    stepAll(frames, performance.now() + 32)
    expect(collide).not.toHaveBeenCalled()
  })

  it('squashes and reports a bump from a neighbour', () => {
    const frames = stubFrames()
    const plane = document.createElement('div')
    const onImpact = vi.fn<(x: number, strength: number) => void>()
    const render = vi.fn<(state: TumbleState) => void>()
    roll({ onImpact, plane, render })
    roll({ plane })
    stepAll(frames, performance.now() + 16)
    const [[bumped, other]] = pairs()
    bumped.onBump(12, 0.5)
    other.onBump(30, 2)
    expect(onImpact).toHaveBeenCalledExactlyOnceWith(12, 0.325)
    stepAll(frames, performance.now() + 32)
    const [[{ sx, sy }]] = render.mock.calls.slice(-1)
    expect(sx).toBeGreaterThan(1)
    expect(sy).toBeLessThan(1)
  })
})
