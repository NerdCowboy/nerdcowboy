// @vitest-environment happy-dom
import { setImmediate } from 'node:timers/promises'

import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { initCowbells } from './cowbell'

const audios: Array<FakeAudio> = []

class FakeAudio extends EventTarget {
  public currentTime = -1

  public ended = false

  public pause = vi.fn<() => void>(() => {
    this.paused = true
  })

  public paused = true

  public play = vi.fn<() => Promise<void>>(async () => {
    this.paused = false
    const pending = Promise.withResolvers<null>()
    this.plays.push(pending)
    await pending.promise
  })

  public plays: Array<PromiseWithResolvers<null>> = []

  public preload = ''

  public readonly src: string

  public constructor(src: string) {
    super()
    this.src = src
    audios.push(this)
  }
}

const MARKUP = `
  <a href="tel:1" data-cowbell="bell" data-cowbell-hit="/hit.m4a" data-cowbell-song="/song.m4a">bell</a>
  <audio data-cowbell-audio="bell"></audio>
  <div data-cowbell-producer="bell" inert><button type="button" data-cowbell-stop>x</button></div>
  <button type="button" id="elsewhere">elsewhere</button>`

interface Sequence {
  cowbell: HTMLAnchorElement
  frames: { pending: () => number; run: (ms: number) => void }
  producer: HTMLElement
  song: FakeAudio
  voice: HTMLAudioElement
  voicePlays: Array<PromiseWithResolvers<null>>
}

const stubFrames = (): Sequence['frames'] => {
  const pending = new Map<number, FrameRequestCallback>()
  let nextFrame = 0
  let clock = 0
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  vi.stubGlobal('requestAnimationFrame', (onFrame: FrameRequestCallback) => {
    nextFrame += 1
    pending.set(nextFrame, onFrame)
    return nextFrame
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    pending.delete(id)
  })
  return {
    pending: () => pending.size,
    run: (ms: number): void => {
      clock += ms
      const due = [...pending.values()]
      pending.clear()
      for (const onFrame of due) {
        onFrame(clock)
      }
    },
  }
}

const flush = async (): Promise<void> => {
  await setImmediate()
}

// Rings twice (hit, then the voice), leaving the voice playing.
const startSequence = async (): Promise<Sequence> => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
  vi.stubGlobal('Audio', FakeAudio)
  const frames = stubFrames()
  onTestFinished(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    audios.length = 0
    document.body.replaceChildren()
  })
  document.body.innerHTML = MARKUP
  const [cowbell] = document.querySelectorAll('a')
  const [voice] = document.querySelectorAll('audio')
  const [producer] = document.querySelectorAll('div')
  const voicePlays: Array<PromiseWithResolvers<null>> = []
  vi.spyOn(voice, 'play').mockImplementation(async () => {
    const pending = Promise.withResolvers<null>()
    voicePlays.push(pending)
    await pending.promise
  })
  vi.spyOn(voice, 'pause')
  initCowbells()
  cowbell.click()
  const [hit, song] = audios
  hit.plays[0].resolve(null)
  await flush()
  vi.advanceTimersByTime(250)
  cowbell.click()
  return { cowbell, frames, producer, song, voice, voicePlays }
}

const escape = (): void => {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
}

const isShown = (producer: HTMLElement): boolean =>
  producer.classList.contains('is-in') && !producer.inert

describe('cowbell sequence', () => {
  it('plays the song from the top when the voice ends', async () => {
    const { song, voice } = await startSequence()
    expect(song.play).not.toHaveBeenCalled()
    voice.dispatchEvent(new Event('ended'))
    expect(voice.pause).toHaveBeenCalledOnce()
    expect(song.play).toHaveBeenCalledOnce()
    expect(song.currentTime).toBe(0)
  })

  it('falls back to the song after 2.5s, starting it only once', async () => {
    const { song, voice } = await startSequence()
    vi.advanceTimersByTime(2499)
    expect(song.play).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(song.play).toHaveBeenCalledOnce()
    voice.dispatchEvent(new Event('ended'))
    expect(song.play).toHaveBeenCalledOnce()
  })

  it('goes straight to the song if the voice cannot play', async () => {
    const { song, voicePlays } = await startSequence()
    voicePlays[0].reject(new Error('blocked'))
    await flush()
    expect(song.play).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(2500)
    expect(song.play).toHaveBeenCalledOnce()
  })

  it('ignores rings while the sequence plays', async () => {
    const { cowbell, voicePlays } = await startSequence()
    vi.advanceTimersByTime(250)
    cowbell.click()
    expect(voicePlays).toHaveLength(1)
  })

  it('hides the producer and allows a new ring once the song ends', async () => {
    const { cowbell, producer, song, voice, voicePlays } = await startSequence()
    expect(isShown(producer)).toBe(true)
    voice.dispatchEvent(new Event('ended'))
    song.dispatchEvent(new Event('ended'))
    expect(isShown(producer)).toBe(false)
    expect(song.pause).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(250)
    cowbell.click()
    expect(voicePlays).toHaveLength(2)
  })

  it('finishes 8s into the song even if it never ends', async () => {
    const { cowbell, producer, voice } = await startSequence()
    voice.dispatchEvent(new Event('ended'))
    cowbell.classList.add('is-beat')
    vi.advanceTimersByTime(7999)
    expect(isShown(producer)).toBe(true)
    vi.advanceTimersByTime(1)
    expect(isShown(producer)).toBe(false)
    expect(cowbell.classList.contains('is-beat')).toBe(false)
  })
})

describe('stopping the cowbell', () => {
  it('stops from the X button and hands focus back to the cowbell', async () => {
    const { cowbell, producer, voice } = await startSequence()
    const [stop] = producer.querySelectorAll('button')
    stop.focus()
    stop.click()
    expect(isShown(producer)).toBe(false)
    expect(voice.pause).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(cowbell)
  })

  it('stops on Escape, leaving focus alone outside the producer', async () => {
    const { producer } = await startSequence()
    const [elsewhere] = document.querySelectorAll<HTMLElement>('#elsewhere')
    elsewhere.focus()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    expect(isShown(producer)).toBe(true)
    escape()
    expect(isShown(producer)).toBe(false)
    expect(document.activeElement).toBe(elsewhere)
  })

  it('never starts the song once stopped during the voice', async () => {
    const { song, voicePlays } = await startSequence()
    escape()
    voicePlays[0].reject(new Error('interrupted'))
    await flush()
    vi.advanceTimersByTime(3000)
    expect(song.play).not.toHaveBeenCalled()
  })

  it('does not follow a song that was stopped before it got going', async () => {
    const { frames, song, voice } = await startSequence()
    voice.dispatchEvent(new Event('ended'))
    escape()
    song.plays[0].resolve(null)
    await flush()
    expect(frames.pending()).toBe(0)
  })

  it('lets a failed song play go quietly', async () => {
    const { frames, producer, song, voice } = await startSequence()
    voice.dispatchEvent(new Event('ended'))
    song.plays[0].reject(new Error('blocked'))
    await flush()
    expect(frames.pending()).toBe(0)
    expect(isShown(producer)).toBe(true)
  })
})

const startSong = async (): Promise<Sequence> => {
  const sequence = await startSequence()
  sequence.voice.dispatchEvent(new Event('ended'))
  sequence.song.plays[0].resolve(null)
  await flush()
  sequence.song.currentTime = 0
  return sequence
}

const beatDir = (cowbell: HTMLElement): string =>
  cowbell.style.getPropertyValue('--beat-dir')

describe('cowbell beats', () => {
  it('swings just ahead of each hit, alternating direction', async () => {
    const { cowbell, frames } = await startSong()
    frames.run(0)
    expect(cowbell.classList.contains('is-beat')).toBe(true)
    expect(beatDir(cowbell)).toBe('1')
    frames.run(300)
    expect(beatDir(cowbell)).toBe('1')
    frames.run(100)
    expect(beatDir(cowbell)).toBe('-1')
  })

  it('catches up on every hit when currentTime jumps', async () => {
    const { cowbell, frames, song } = await startSong()
    const reflows = vi.spyOn(cowbell, 'getBoundingClientRect')
    frames.run(0)
    song.currentTime = 1.7
    frames.run(16)
    expect(reflows).toHaveBeenCalledTimes(5)
    song.currentTime = 7
    frames.run(16)
    frames.run(16)
    expect(reflows).toHaveBeenCalledTimes(16)
    expect(frames.pending()).toBe(1)
  })

  it.each([
    { ended: false, paused: true, state: 'pauses' },
    { ended: true, paused: false, state: 'ends' },
  ])('stops following when the song $state', async ({ ended, paused }) => {
    const { frames, song } = await startSong()
    frames.run(0)
    expect(frames.pending()).toBe(1)
    song.ended = ended
    song.paused = paused
    frames.run(16)
    expect(frames.pending()).toBe(0)
  })
})
