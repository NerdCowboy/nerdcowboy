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

describe('rollTumbleweed', () => {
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
