// @vitest-environment happy-dom
import type { MockInstance } from 'vite-plus/test'
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { pickGround, spawnHorse } from './horseRide'
import { prefersReducedMotion } from './math'
import { rollWeedOn } from './rollWeed'
import { initTumbleweedDrift } from './tumbleweedDrift'

vi.mock(import('./horseRide'), () => ({
  pickGround: vi.fn<typeof pickGround>(),
  spawnHorse: vi.fn<typeof spawnHorse>(),
}))
vi.mock(import('./rollWeed'), () => ({
  rollWeedOn: vi.fn<typeof rollWeedOn>(() => vi.fn<() => void>()),
}))
vi.mock(import('./math'), async (importOriginal) => ({
  ...(await importOriginal()),
  prefersReducedMotion: vi.fn<() => boolean>(() => false),
}))

interface Drift {
  page: EventTarget
  random: MockInstance<() => number>
  stage: HTMLElement
}

const setup = (data: Record<string, string>): Drift => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'performance'] })
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.5)
  const page = new EventTarget()
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page))
  const stage = document.createElement('div')
  Object.assign(stage.dataset, data)
  document.body.append(stage)
  vi.mocked(pickGround).mockReturnValue({ el: stage, onFooter: false })
  initTumbleweedDrift(stage)
  onTestFinished(() => {
    stage.remove()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.clearAllMocks()
  })
  return { page, random, stage }
}

const WITH_HORSE = { horseSrc: '/horse.svg', src: '/weed.svg' }

const type = (page: EventTarget, text: string, mods = {}): void => {
  for (const key of text) {
    page.dispatchEvent(new KeyboardEvent('keydown', { key, ...mods }))
  }
}

const must = <T>(value: T): NonNullable<T> =>
  value ?? expect.unreachable('missing value')

const rolls = (): number => vi.mocked(rollWeedOn).mock.calls.length

const weeds = (el: HTMLElement): Array<HTMLElement> => [
  ...el.querySelectorAll<HTMLElement>('.lr-drift'),
]

describe('initTumbleweedDrift: yeehaw', () => {
  it('does nothing without a weed image', () => {
    const { page } = setup({})
    type(page, 'yeehaw')
    vi.advanceTimersByTime(120_000)
    expect(rollWeedOn).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('sends a horse and a weed, then a straggler', () => {
    const { page, stage } = setup(WITH_HORSE)
    type(page, 'YeeHaw')
    const ground = { el: stage, onFooter: false }
    expect(spawnHorse).toHaveBeenCalledExactlyOnceWith('/horse.svg', ground)
    expect(rollWeedOn).toHaveBeenCalledExactlyOnceWith(stage, weeds(stage)[0], {
      loudness: 86 / 96,
      onEnd: expect.any(Function),
      size: 86,
    })
    vi.advanceTimersByTime(575)
    expect(rolls()).toBe(2)
  })

  it('builds the weed from the stage image', () => {
    const { page, stage } = setup(WITH_HORSE)
    type(page, 'yeehaw')
    const [weed] = weeds(stage)
    expect(weed.style.width).toBe('86px')
    expect(weed.classList.contains('is-footer')).toBe(false)
    expect(must(weed.querySelector('img')).getAttribute('src')).toBe(
      '/weed.svg'
    )
  })

  it('shrinks weeds to match the footer horse', () => {
    const { page } = setup(WITH_HORSE)
    const desert = document.createElement('div')
    vi.mocked(pickGround).mockReturnValue({ el: desert, onFooter: true })
    type(page, 'yeehaw')
    const [weed] = weeds(desert)
    expect(weed.style.height).toBe(`${86 * 0.4}px`)
    expect(weed.classList.contains('is-footer')).toBe(true)
    expect(vi.mocked(rollWeedOn).mock.calls[0][2].loudness).toBe(86 / 96)
  })

  it('skips the horse without a horse sprite', () => {
    const { page } = setup({ src: '/weed.svg' })
    type(page, 'yeehaw')
    expect(spawnHorse).not.toHaveBeenCalled()
    expect(rolls()).toBe(1)
  })

  it('ignores shortcuts and named keys', () => {
    const { page } = setup(WITH_HORSE)
    type(page, 'yeehaw', { metaKey: true })
    type(page, 'yeehaw', { ctrlKey: true })
    type(page, 'yeehaw', { altKey: true })
    type(page, 'yeeha')
    page.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    type(page, 'w')
    expect(rolls()).toBe(1)
  })

  it('ignores typing in a form field', () => {
    const { page } = setup(WITH_HORSE)
    const input = document.createElement('input')
    document.body.append(input)
    input.focus()
    onTestFinished(() => {
      input.remove()
    })
    type(page, 'yeehaw')
    expect(rolls()).toBe(0)
  })

  it('works with nothing focused', () => {
    const { page } = setup(WITH_HORSE)
    vi.spyOn(document, 'activeElement', 'get').mockReturnValue(null)
    type(page, 'yeehaw')
    expect(rolls()).toBe(1)
  })

  it('needs the whole word again for another posse', () => {
    const { page } = setup(WITH_HORSE)
    type(page, 'yeehawhaw')
    expect(rolls()).toBe(1)
  })
})

describe('initTumbleweedDrift: limits', () => {
  it('keeps at most two weeds in flight', () => {
    const { page, stage } = setup(WITH_HORSE)
    type(page, 'yeehaw')
    vi.advanceTimersByTime(575)
    type(page, 'yeehaw')
    expect(rolls()).toBe(2)
    const [[, first, { onEnd }]] = vi.mocked(rollWeedOn).mock.calls
    must(onEnd)()
    expect(first.isConnected).toBe(false)
    type(page, 'yeehaw')
    expect(rolls()).toBe(3)
    expect(weeds(stage)).toHaveLength(2)
  })

  it('stays still in a hidden tab', () => {
    const { page } = setup(WITH_HORSE)
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    type(page, 'yeehaw')
    expect(rolls()).toBe(0)
  })

  it('stays still for reduced motion', () => {
    const { page } = setup(WITH_HORSE)
    vi.mocked(prefersReducedMotion).mockReturnValue(true)
    onTestFinished(() => {
      vi.mocked(prefersReducedMotion).mockReturnValue(false)
    })
    type(page, 'yeehaw')
    expect(rolls()).toBe(0)
  })
})

describe('initTumbleweedDrift: idle gusts', () => {
  it('waits out a quiet minute, then blows weeds through', () => {
    const { stage } = setup(WITH_HORSE)
    vi.advanceTimersByTime(68_449)
    expect(rolls()).toBe(0)
    vi.advanceTimersByTime(1)
    expect(rollWeedOn).toHaveBeenCalledWith(stage, expect.any(HTMLElement), {
      loudness: 86 / 96,
      onEnd: expect.any(Function),
      size: 86,
    })
    vi.advanceTimersByTime(7000)
    expect(rolls()).toBe(2)
    expect(spawnHorse).not.toHaveBeenCalled()
  })

  it('starts the quiet minute over when the visitor stirs', () => {
    const { page } = setup(WITH_HORSE)
    vi.advanceTimersByTime(30_000)
    page.dispatchEvent(new Event('pointermove'))
    vi.advanceTimersByTime(68_449)
    expect(rolls()).toBe(0)
    vi.advanceTimersByTime(1)
    expect(rolls()).toBe(1)
  })

  it('sometimes sends a pair, sometimes waits out a long lull', () => {
    const { random } = setup(WITH_HORSE)
    vi.advanceTimersByTime(68_449)
    random.mockReturnValue(0.1)
    vi.advanceTimersByTime(475)
    expect(rolls()).toBe(1)
    vi.advanceTimersByTime(1)
    expect(rolls()).toBe(2)
    for (const call of vi.mocked(rollWeedOn).mock.calls) {
      must(call[2].onEnd)()
    }
    vi.advanceTimersByTime(15_200 - 476)
    expect(rolls()).toBe(2)
    vi.advanceTimersByTime(1)
    expect(rolls()).toBe(3)
  })
})
