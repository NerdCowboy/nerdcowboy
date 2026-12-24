import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { bindCampfireAudio } from './campfire'

type FrameFn = (now: number) => void

const eventOf = (type: string, props: object): Event =>
  Object.assign(new Event(type), props)

const mouse = { pointerType: 'mouse' }

const settle = async (): Promise<void> => {
  await Promise.resolve()
  await Promise.resolve()
}

// play() resolves when the test says so, like a slow network or decode.
const fakeAudio = (): {
  audio: Pick<HTMLAudioElement, 'pause' | 'paused' | 'play' | 'volume'>
  pause: ReturnType<typeof vi.fn<() => void>>
  rejectPlay: () => Promise<void>
  resolvePlay: () => Promise<void>
  state: { paused: boolean; volume: number }
} => {
  const state = { paused: true, volume: 1 }
  const pending = Promise.withResolvers<null>()
  const pause = vi.fn<() => void>(() => {
    state.paused = true
  })
  const audio = {
    pause,
    get paused(): boolean {
      return state.paused
    },
    play: async (): Promise<void> => {
      state.paused = false
      await pending.promise
    },
    get volume(): number {
      return state.volume
    },
    set volume(next: number) {
      state.volume = next
    },
  }
  return {
    audio,
    pause,
    rejectPlay: async (): Promise<void> => {
      pending.reject(new Error('NotAllowedError'))
      await settle()
    },
    resolvePlay: async (): Promise<void> => {
      pending.resolve(null)
      await settle()
    },
    state,
  }
}

const setup = (): {
  doc: EventTarget & { hidden: boolean }
  footer: EventTarget
  frames: Array<FrameFn>
  page: EventTarget
  sound: ReturnType<typeof fakeAudio>
} => {
  const frames: Array<FrameFn> = []
  vi.stubGlobal('requestAnimationFrame', (frame: FrameFn) => {
    frames.push(frame)
    return frames.length
  })
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames.length = 0
  })
  const doc = Object.assign(new EventTarget(), { hidden: false })
  vi.stubGlobal('document', doc)
  const page = new EventTarget()
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page))
  onTestFinished(() => {
    vi.unstubAllGlobals()
  })
  const footer = new EventTarget()
  const sound = fakeAudio()
  bindCampfireAudio(footer, sound.audio)
  return { doc, footer, frames, page, sound }
}

const runFrames = (frames: Array<FrameFn>): void => {
  const late = performance.now() + 10_000
  for (let frame = frames.shift(); frame; frame = frames.shift()) {
    frame(late)
  }
}

describe('campfire audio', () => {
  it('fades in once play() resolves', async () => {
    const { footer, frames, sound } = setup()
    footer.dispatchEvent(eventOf('pointerenter', mouse))
    expect(sound.state.volume).toBe(0)
    await sound.resolvePlay()
    runFrames(frames)
    expect(sound.state.volume).toBeCloseTo(0.45)
    expect(sound.pause).not.toHaveBeenCalled()
  })

  it('stays out when doused before play() resolves', async () => {
    const { footer, frames, sound } = setup()
    footer.dispatchEvent(eventOf('pointerenter', mouse))
    footer.dispatchEvent(eventOf('pointerleave', mouse))
    await sound.resolvePlay()
    runFrames(frames)
    expect(sound.pause).toHaveBeenCalledWith()
    expect(sound.state.paused).toBe(true)
    expect(sound.state.volume).toBe(0)
  })

  it('pauses immediately when the tab is hidden, without a frame', async () => {
    const { doc, footer, frames, sound } = setup()
    footer.dispatchEvent(eventOf('pointerenter', mouse))
    await sound.resolvePlay()
    doc.hidden = true
    doc.dispatchEvent(new Event('visibilitychange'))
    expect(sound.pause).toHaveBeenCalledOnce()
    expect(frames).toHaveLength(0)
  })

  it('pauses immediately on pagehide', async () => {
    const { footer, page, sound } = setup()
    footer.dispatchEvent(eventOf('pointerenter', mouse))
    await sound.resolvePlay()
    page.dispatchEvent(new Event('pagehide'))
    expect(sound.pause).toHaveBeenCalledOnce()
  })

  it('fades out on Escape', async () => {
    const { doc, footer, frames, sound } = setup()
    footer.dispatchEvent(eventOf('pointerenter', mouse))
    await sound.resolvePlay()
    runFrames(frames)
    doc.dispatchEvent(eventOf('keydown', { key: 'Escape' }))
    expect(sound.pause).not.toHaveBeenCalled()
    runFrames(frames)
    expect(sound.pause).toHaveBeenCalledOnce()
  })
})

const outsidePress = (): Event => eventOf('pointerdown', {})

describe('campfire audio inputs', () => {
  it('ignores touch and pen hover', () => {
    const { footer, sound } = setup()
    footer.dispatchEvent(eventOf('pointerenter', { pointerType: 'touch' }))
    expect(sound.state).toStrictEqual({ paused: true, volume: 1 })
    footer.dispatchEvent(eventOf('pointerleave', { pointerType: 'pen' }))
    expect(sound.pause).not.toHaveBeenCalled()
  })

  it('lights on a tap and keeps burning for presses inside the footer', async () => {
    const { doc, footer, frames, sound } = setup()
    footer.dispatchEvent(new Event('pointerdown'))
    await sound.resolvePlay()
    runFrames(frames)
    doc.dispatchEvent(
      eventOf('pointerdown', { composedPath: () => [footer, doc] })
    )
    expect(frames).toHaveLength(0)
    expect(sound.state.volume).toBeCloseTo(0.45)
  })

  it('fades out and pauses on a press anywhere else', async () => {
    const { doc, footer, frames, sound } = setup()
    footer.dispatchEvent(new Event('pointerdown'))
    await sound.resolvePlay()
    runFrames(frames)
    doc.dispatchEvent(outsidePress())
    runFrames(frames)
    expect(sound.state.volume).toBe(0)
    expect(sound.pause).toHaveBeenCalledOnce()
  })

  it('ignores other keys and visibility changes to a visible tab', async () => {
    const { doc, footer, frames, sound } = setup()
    footer.dispatchEvent(eventOf('pointerenter', mouse))
    await sound.resolvePlay()
    runFrames(frames)
    doc.dispatchEvent(eventOf('keydown', { key: 'Enter' }))
    doc.dispatchEvent(new Event('visibilitychange'))
    expect(frames).toHaveLength(0)
    expect(sound.pause).not.toHaveBeenCalled()
  })

  it('does nothing when doused while already out', () => {
    const { doc, frames, sound } = setup()
    doc.dispatchEvent(eventOf('keydown', { key: 'Escape' }))
    expect(frames).toHaveLength(0)
    expect(sound.pause).not.toHaveBeenCalled()
  })
})

describe('campfire audio fades', () => {
  it('ramps the volume over successive frames', async () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
    onTestFinished(() => {
      now.mockRestore()
    })
    const { footer, frames, sound } = setup()
    footer.dispatchEvent(eventOf('pointerenter', mouse))
    await sound.resolvePlay()
    const [halfway] = frames.splice(0)
    halfway(1350)
    expect(sound.state.volume).toBeCloseTo(0.225)
    expect(frames).toHaveLength(1)
    frames[0](1700)
    expect(sound.state.volume).toBeCloseTo(0.45)
  })

  it('keeps the fire lit when re-lit during a fade-out', async () => {
    const { footer, frames, sound } = setup()
    footer.dispatchEvent(eventOf('pointerenter', mouse))
    await sound.resolvePlay()
    runFrames(frames)
    footer.dispatchEvent(eventOf('pointerleave', mouse))
    footer.dispatchEvent(eventOf('pointerenter', mouse))
    expect(sound.state.volume).toBeCloseTo(0.45)
    runFrames(frames)
    await sound.resolvePlay()
    runFrames(frames)
    expect(sound.pause).not.toHaveBeenCalled()
    expect(sound.state.volume).toBeCloseTo(0.45)
  })

  it('stays silent when the browser blocks play()', async () => {
    const { footer, frames, sound } = setup()
    footer.dispatchEvent(eventOf('pointerenter', mouse))
    await sound.rejectPlay()
    expect(frames).toHaveLength(0)
    expect(sound.state.volume).toBe(0)
  })
})
