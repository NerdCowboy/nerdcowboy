// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { trackWidth } from './dom'
import { puffDust } from './dust'
import { rollWeedOn } from './rollWeed'
import { playTumbleLanding, windDown, windUp } from './tumbleSound'
import type { TumbleState } from './tumbleweedRoll'
import { rollTumbleweed } from './tumbleweedRoll'

vi.mock(import('./dust'), () => ({ puffDust: vi.fn<typeof puffDust>() }))
vi.mock(import('./dom'), () => ({ trackWidth: vi.fn<typeof trackWidth>() }))
vi.mock(import('./tumbleSound'), () => ({
  playTumbleLanding: vi.fn<typeof playTumbleLanding>(),
  windDown: vi.fn<typeof windDown>(),
  windUp: vi.fn<typeof windUp>(),
}))
vi.mock(import('./tumbleweedRoll'), () => ({
  rollTumbleweed: vi.fn<typeof rollTumbleweed>(() => vi.fn<() => void>()),
}))

const stageWidth = (): number => 400

type RollOptions = Parameters<typeof rollTumbleweed>[0]

const setup = (): {
  container: HTMLElement
  stop: ReturnType<typeof vi.fn<() => void>>
  weed: HTMLElement
} => {
  const stop = vi.fn<() => void>()
  vi.mocked(trackWidth).mockReturnValue({ stop, width: stageWidth })
  onTestFinished(() => {
    vi.clearAllMocks()
  })
  return {
    container: document.createElement('div'),
    stop,
    weed: document.createElement('div'),
  }
}

const rolled = (): RollOptions => {
  const [[options]] = vi.mocked(rollTumbleweed).mock.calls
  return options
}

const must = <T>(value: T): NonNullable<T> =>
  value ?? expect.unreachable('missing roll option')

const state: TumbleState = { angle: 1, sx: 1.1, sy: 0.9, x: 12.34, y: 5 }

describe('rollWeedOn', () => {
  it('rolls the weed on its container and returns the cancel handle', () => {
    const { container, weed } = setup()
    const cancel = rollWeedOn(container, weed, { size: 60 })
    const options = rolled()
    expect(trackWidth).toHaveBeenCalledWith(container)
    expect(options.plane).toBe(container)
    expect(options.size).toBe(60)
    expect(options.width).toBe(stageWidth)
    expect(cancel).toBe(vi.mocked(rollTumbleweed).mock.results[0].value)
  })

  it('measures a separate width element when given one', () => {
    const { container, weed } = setup()
    const widthOf = document.createElement('section')
    rollWeedOn(container, weed, { size: 60, widthOf })
    expect(trackWidth).toHaveBeenCalledWith(widthOf)
  })

  it('transforms the weed itself by default', () => {
    const { container, weed } = setup()
    rollWeedOn(container, weed, { size: 60 })
    rolled().render(state)
    expect(weed.style.transform).toBe(
      'translate(12.3px, -5.0px) rotate(1.000rad) scale(1.100, 0.900)'
    )
  })

  it('hands frames to a custom renderer instead', () => {
    const { container, weed } = setup()
    const render = vi.fn<(next: TumbleState) => void>()
    rollWeedOn(container, weed, { render, size: 60 })
    rolled().render(state)
    expect(render).toHaveBeenCalledExactlyOnceWith(state)
    expect(weed.style.transform).toBe('')
  })

  it('holds the wind up from start to end', () => {
    const { container, stop, weed } = setup()
    const onStart = vi.fn<() => void>()
    const onEnd = vi.fn<() => void>()
    rollWeedOn(container, weed, { onEnd, onStart, size: 60 })
    const options = rolled()
    must(options.onStart)()
    expect(windUp).toHaveBeenCalledOnce()
    expect(onStart).toHaveBeenCalledOnce()
    must(options.onEnd)()
    expect(stop).toHaveBeenCalledOnce()
    expect(windDown).toHaveBeenCalledOnce()
    expect(onEnd).toHaveBeenCalledOnce()
  })

  it('leaves the wind alone when a roll ends before it starts', () => {
    const { container, stop, weed } = setup()
    rollWeedOn(container, weed, { size: 60 })
    must(rolled().onEnd)()
    expect(stop).toHaveBeenCalledOnce()
    expect(windDown).not.toHaveBeenCalled()
  })

  it('starts without an onStart callback', () => {
    const { container, weed } = setup()
    rollWeedOn(container, weed, { size: 60 })
    must(rolled().onStart)()
    expect(windUp).toHaveBeenCalledOnce()
  })

  it('puffs dust and plays a panned, scaled landing on impact', () => {
    const { container, weed } = setup()
    rollWeedOn(container, weed, { loudness: 0.5, size: 60 })
    must(rolled().onImpact)(300, 0.8)
    expect(puffDust).toHaveBeenCalledExactlyOnceWith(container, 300, 0.8)
    expect(playTumbleLanding).toHaveBeenCalledExactlyOnceWith(0.4, 0.5)
  })

  it('lands at full loudness by default', () => {
    const { container, weed } = setup()
    rollWeedOn(container, weed, { size: 60 })
    must(rolled().onImpact)(0, 0.6)
    expect(playTumbleLanding).toHaveBeenCalledExactlyOnceWith(0.6, -1)
  })

  it('leaves a faint dust trail', () => {
    const { container, weed } = setup()
    rollWeedOn(container, weed, { size: 60 })
    must(rolled().onTrail)(80)
    expect(puffDust).toHaveBeenCalledExactlyOnceWith(container, 80, 0.15)
  })
})
