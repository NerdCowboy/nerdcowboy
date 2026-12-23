import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { bindCampfireAudio } from './campfire'

type FrameFn = (now: number) => void

const eventOf = (type: string, props: object): Event =>
  Object.assign(new Event(type), props)

const mouse = { pointerType: 'mouse' }

// play() resolves when the test says so, like a slow network or decode.
const fakeAudio = (): {
  audio: Pick<HTMLAudioElement, 'pause' | 'paused' | 'play' | 'volume'>
  pause: ReturnType<typeof vi.fn<() => void>>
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
    resolvePlay: async (): Promise<void> => {
      pending.resolve(null)
      await Promise.resolve()
      await Promise.resolve()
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
