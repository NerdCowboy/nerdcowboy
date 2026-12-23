// @vitest-environment happy-dom
import { setImmediate } from 'node:timers/promises'

import type { Mock } from 'vite-plus/test'
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { initCowbells } from './cowbell'

const audios: Array<FakeAudio> = []

class FakeAudio extends EventTarget {
  public currentTime = -1

  public pause = vi.fn<() => void>()

  public play = vi.fn<() => Promise<void>>(async () => {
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

const BELL =
  '<a href="tel:1" data-cowbell="bell" data-cowbell-hit="/hit.m4a" data-cowbell-song="/song.m4a">bell</a>'
const VOICE = '<audio data-cowbell-audio="bell" preload="none"></audio>'
const PRODUCER =
  '<div data-cowbell-producer="bell" inert><img loading="lazy" alt=""><button type="button" data-cowbell-stop>x</button></div>'

interface Bell {
  clip: (src: string) => FakeAudio
  cowbell: HTMLAnchorElement
  voice: HTMLAudioElement
  voicePlay: Mock<() => Promise<void>>
}

const mount = (markup = BELL + VOICE + PRODUCER): Bell => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
  vi.stubGlobal('Audio', FakeAudio)
  onTestFinished(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    audios.length = 0
    document.body.replaceChildren()
  })
  document.body.innerHTML = markup
  const [cowbell] = document.querySelectorAll('a')
  const [voice] = document.querySelectorAll('audio')
  const voicePlay = vi.fn<() => Promise<void>>(async () => {
    await Promise.resolve()
  })
  for (const audio of document.querySelectorAll('audio')) {
    vi.spyOn(audio, 'play').mockImplementation(voicePlay)
  }
  initCowbells()
  return {
    clip: (src: string): FakeAudio => {
      const match = audios.find((audio) => audio.src === src)
      if (!match) {
        throw new TypeError(`no ${src} clip`)
      }
      return match
    },
    cowbell,
    voice,
    voicePlay,
  }
}

const flush = async (): Promise<void> => {
  await setImmediate()
}

const playHit = async (bell: Bell): Promise<void> => {
  bell.cowbell.click()
  bell.clip('/hit.m4a').plays[0].resolve(null)
  await flush()
  vi.advanceTimersByTime(250)
}

describe('cowbell priming', () => {
  it('loads both clips and the voice on first approach', () => {
    const { clip, cowbell, voice } = mount()
    cowbell.dispatchEvent(new Event('focus'))
    expect(audios.map(({ src }) => src)).toStrictEqual([
      '/hit.m4a',
      '/song.m4a',
    ])
    expect(clip('/hit.m4a').preload).toBe('auto')
    expect(clip('/song.m4a').preload).toBe('auto')
    expect(voice.preload).toBe('auto')
  })

  it('loads the producer eagerly and only primes once', () => {
    const { cowbell } = mount()
    cowbell.dispatchEvent(new Event('pointerdown'))
    cowbell.dispatchEvent(new Event('focus'))
    cowbell.click()
    const [img] = document.querySelectorAll('img')
    expect(img.getAttribute('loading')).toBe('eager')
    expect(audios).toHaveLength(2)
  })

  it('binds each cowbell only once', () => {
    const { clip, cowbell } = mount()
    initCowbells()
    cowbell.click()
    expect(cowbell.dataset.cowbellBound).toBe('1')
    expect(clip('/hit.m4a').play).toHaveBeenCalledOnce()
  })

  it.each([
    { markup: BELL + PRODUCER, missing: 'voice' },
    { markup: BELL.replace(' data-cowbell-hit', ' x') + VOICE, missing: 'hit' },
    {
      markup: BELL.replace(' data-cowbell-song', ' x') + VOICE,
      missing: 'song',
    },
  ])('stays silent without its $missing clip', ({ markup }) => {
    const { cowbell } = mount(markup)
    cowbell.dispatchEvent(new Event('focus'))
    cowbell.click()
    expect(audios).toHaveLength(0)
    expect(cowbell.classList.contains('is-ringing')).toBe(false)
  })
})

describe('cowbell rings', () => {
  it('plays the hit clip from the top on the first ring', () => {
    const { clip, cowbell, voicePlay } = mount()
    cowbell.click()
    expect(clip('/hit.m4a').play).toHaveBeenCalledOnce()
    expect(clip('/hit.m4a').currentTime).toBe(0)
    expect(cowbell.classList.contains('is-ringing')).toBe(true)
    expect(cowbell.style.getPropertyValue('--ring')).toBe('1')
    expect(voicePlay).not.toHaveBeenCalled()
  })

  it('starts the producer sequence once the hit has played', async () => {
    const bell = mount()
    await playHit(bell)
    bell.cowbell.dispatchEvent(new Event('mouseenter'))
    const [producer] = document.querySelectorAll('div')
    expect(bell.voicePlay).toHaveBeenCalledOnce()
    expect(bell.voice.currentTime).toBe(0)
    expect(producer.classList.contains('is-in')).toBe(true)
    expect(producer.inert).toBe(false)
    expect(bell.cowbell.style.getPropertyValue('--ring')).toBe('2')
  })

  it('keeps playing the hit until one gets through', async () => {
    const { clip, cowbell, voicePlay } = mount()
    cowbell.click()
    clip('/hit.m4a').plays[0].reject(new Error('blocked'))
    await flush()
    vi.advanceTimersByTime(250)
    cowbell.click()
    expect(clip('/hit.m4a').play).toHaveBeenCalledTimes(2)
    expect(voicePlay).not.toHaveBeenCalled()
  })

  it('rings at most once per 250ms', () => {
    const { clip, cowbell } = mount()
    cowbell.click()
    vi.advanceTimersByTime(249)
    cowbell.dispatchEvent(new Event('mouseenter'))
    expect(clip('/hit.m4a').play).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(1)
    cowbell.dispatchEvent(new Event('mouseenter'))
    expect(clip('/hit.m4a').play).toHaveBeenCalledTimes(2)
  })

  it('settles the bell when its animation ends', () => {
    const { cowbell } = mount()
    cowbell.click()
    cowbell.classList.add('is-beat')
    cowbell.dispatchEvent(new Event('animationend'))
    expect(cowbell.className).toBe('')
  })

  it('plays the sequence without a producer', async () => {
    const bell = mount(BELL + VOICE)
    await playHit(bell)
    bell.cowbell.click()
    expect(bell.voicePlay).toHaveBeenCalledOnce()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    vi.advanceTimersByTime(250)
    bell.cowbell.click()
    expect(bell.voicePlay).toHaveBeenCalledTimes(2)
  })

  it('handles a producer with no image or stop button', async () => {
    const bell = mount(
      `${BELL}${VOICE}<div data-cowbell-producer="bell"></div>`
    )
    await playHit(bell)
    bell.cowbell.click()
    const [producer] = document.querySelectorAll('div')
    expect(producer.classList.contains('is-in')).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(producer.classList.contains('is-in')).toBe(false)
  })
})
