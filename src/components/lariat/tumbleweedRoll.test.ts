import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import type { TumbleState } from './tumbleweedRoll'
import { rollTumbleweed } from './tumbleweedRoll'

type FrameFn = (now: number) => void

// Queues frames instead of running them, so tests step the roll by hand.
const stubFrames = (): {
  cancel: ReturnType<typeof vi.fn<() => void>>
  frames: Array<FrameFn>
} => {
  const frames: Array<FrameFn> = []
  const cancel = vi.fn<() => void>()
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn<(next: FrameFn) => number>((next) => {
      frames.push(next)
      return frames.length
    })
  )
  vi.stubGlobal('cancelAnimationFrame', cancel)
  onTestFinished(() => {
    vi.unstubAllGlobals()
  })
  return { cancel, frames }
}

// Runs queued frames 16ms apart until the roll stops asking for more.
const drain = (frames: Array<FrameFn>): number => {
  let now = performance.now()
  let count = 0
  for (let frame = frames.shift(); frame; frame = frames.shift()) {
    now += 16
    frame(now)
    count += 1
  }
  return count
}

const fixedRandom = (value: number): void => {
  const random = vi.spyOn(Math, 'random').mockReturnValue(value)
  onTestFinished(() => {
    random.mockRestore()
  })
}

const noop = (): void => {
  // Placeholder callback.
}

describe('rollTumbleweed', () => {
  it('rolls across the stage, then ends exactly once', () => {
    const { frames } = stubFrames()
    const order: Array<string> = []
    const onEnd = vi.fn<() => void>(() => {
      order.push('end')
    })
    const xs: Array<number> = []
    rollTumbleweed({
      onEnd,
      onStart: () => {
        order.push('start')
      },
      render: ({ x }) => {
        xs.push(x)
        order.push('render')
      },
      size: 88,
      width: 300,
    })
    drain(frames)
    expect(onEnd).toHaveBeenCalledOnce()
    expect(order.slice(0, 2)).toStrictEqual(['start', 'render'])
    expect(order.at(-1)).toBe('end')
    expect(xs[0]).toBe(-108)
    expect(xs.at(-1)).toBeGreaterThanOrEqual(388)
  })

  it('reads a width getter every frame, so resizes move the finish', () => {
    const { frames } = stubFrames()
    fixedRandom(0.5)
    const width = vi.fn<() => number>(() => 100)
    rollTumbleweed({ onEnd: noop, render: noop, size: 88, width })
    const narrow = drain(frames)
    expect(width).toHaveBeenCalledTimes(narrow)
    width.mockReturnValue(600)
    rollTumbleweed({ onEnd: noop, render: noop, size: 88, width })
    expect(drain(frames)).toBeGreaterThan(narrow)
  })

  it('reports hard landings after a gust and trails dust on the ground', () => {
    const { frames } = stubFrames()
    fixedRandom(0.5)
    const onImpact = vi.fn<(x: number, strength: number) => void>()
    const onTrail = vi.fn<(x: number) => void>()
    const ys: Array<number> = []
    rollTumbleweed({
      onEnd: noop,
      onImpact,
      onTrail,
      render: ({ y }) => {
        ys.push(y)
      },
      size: 88,
      width: 4000,
    })
    drain(frames)
    expect(Math.max(...ys)).toBeGreaterThan(20)
    expect(onImpact).toHaveBeenCalledWith(
      expect.any(Number),
      expect.any(Number)
    )
    for (const [, strength] of onImpact.mock.calls) {
      expect(strength).toBeGreaterThan(0)
      expect(strength).toBeLessThanOrEqual(1)
    }
    expect(onTrail.mock.calls.length).toBeGreaterThan(5)
  })

  it('rolls the same way with no optional callbacks', () => {
    const { frames } = stubFrames()
    fixedRandom(0.5)
    const onEnd = vi.fn<() => void>()
    rollTumbleweed({ onEnd, render: noop, size: 88, width: 4000 })
    drain(frames)
    expect(onEnd).toHaveBeenCalledOnce()
  })

  it('stops without rendering when a trail callback cancels it', () => {
    const { frames } = stubFrames()
    const onEnd = vi.fn<() => void>()
    const render = vi.fn<(state: TumbleState) => void>()
    const handle = { cancel: noop }
    handle.cancel = rollTumbleweed({
      onEnd,
      onTrail: () => {
        handle.cancel()
      },
      render,
      size: 88,
      width: 500,
    })
    expect(drain(frames)).toBe(1)
    expect(render).toHaveBeenCalledOnce()
    expect(onEnd).toHaveBeenCalledOnce()
  })

  it('ignores a frame that was already queued when cancelled', () => {
    const { frames } = stubFrames()
    const render = vi.fn<(state: TumbleState) => void>()
    const cancel = rollTumbleweed({ onEnd: noop, render, size: 88, width: 500 })
    cancel()
    drain(frames)
    expect(render).toHaveBeenCalledOnce()
  })

  it.each([0, -10, Number.NaN, Number.POSITIVE_INFINITY])(
    'ends an invalid roll (size %s) once, after returning',
    async (size) => {
      stubFrames()
      const onEnd = vi.fn<() => void>()
      const render = vi.fn<(state: TumbleState) => void>()
      const cancel = rollTumbleweed({ onEnd, render, size, width: 500 })
      expect(onEnd).not.toHaveBeenCalled()
      cancel()
      await Promise.resolve()
      expect(onEnd).toHaveBeenCalledOnce()
      expect(render).not.toHaveBeenCalled()
    }
  )

  it('calls onCancel exactly once when cancelled', () => {
    const { cancel: cancelFrame } = stubFrames()
    const onCancel = vi.fn<() => void>()
    const onEnd = vi.fn<() => void>()
    const cancel = rollTumbleweed({
      onCancel,
      onEnd,
      render: vi.fn<(state: TumbleState) => void>(),
      size: 88,
      width: 500,
    })
    cancel()
    cancel()
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onEnd).not.toHaveBeenCalled()
    expect(cancelFrame).toHaveBeenCalledOnce()
  })

  it('ignores a first frame stamped before the roll started', () => {
    const { frames } = stubFrames()
    const render = vi.fn<(state: TumbleState) => void>()
    rollTumbleweed({ onEnd: vi.fn<() => void>(), render, size: 88, width: 500 })
    const [first] = frames
    first(performance.now() - 500)
    const [[initial], [stepped]] = render.mock.calls
    expect(stepped.x).toBe(initial.x)
  })
})
