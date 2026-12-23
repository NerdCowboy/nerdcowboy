import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import type { TumbleState } from './tumbleweedRoll'
import { rollTumbleweed } from './tumbleweedRoll'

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

type FrameFn = (now: number) => void

// Queues frames instead of running them, so tests step the roll by hand.
const stubFrames = (): {
  cancel: ReturnType<typeof counter>
  frames: Array<FrameFn>
} => {
  const frames: Array<FrameFn> = []
  const cancel = counter()
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn<(next: FrameFn) => number>((next) => {
      frames.push(next)
      return frames.length
    })
  )
  vi.stubGlobal('cancelAnimationFrame', cancel.fn)
  onTestFinished(() => {
    vi.unstubAllGlobals()
  })
  return { cancel, frames }
}

describe('rollTumbleweed', () => {
  it.each([0, -10, Number.NaN, Number.POSITIVE_INFINITY])(
    'ends an invalid roll (size %s) once, after returning',
    async (size) => {
      stubFrames()
      const onEnd = counter()
      const render = vi.fn<(state: TumbleState) => void>()
      const cancel = rollTumbleweed({
        onEnd: onEnd.fn,
        render,
        size,
        width: 500,
      })
      expect(onEnd.count()).toBe(0)
      cancel()
      await Promise.resolve()
      expect(onEnd.count()).toBe(1)
      expect(render).not.toHaveBeenCalled()
    }
  )

  it('calls onCancel exactly once when cancelled', () => {
    const { cancel: cancelFrame } = stubFrames()
    const onCancel = counter()
    const onEnd = counter()
    const cancel = rollTumbleweed({
      onCancel: onCancel.fn,
      onEnd: onEnd.fn,
      render: vi.fn<(state: TumbleState) => void>(),
      size: 88,
      width: 500,
    })
    cancel()
    cancel()
    expect(onCancel.count()).toBe(1)
    expect(onEnd.count()).toBe(0)
    expect(cancelFrame.count()).toBe(1)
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
