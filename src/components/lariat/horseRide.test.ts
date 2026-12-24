// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { trackWidth } from './dom'
import { puffDust } from './dust'
import { pickGround, spawnHorse } from './horseRide'
import { prefersReducedMotion } from './math'
import { playHorseGallop } from './tumbleSound'

vi.mock(import('./dust'), () => ({ puffDust: vi.fn<typeof puffDust>() }))
vi.mock(import('./dom'), () => ({ trackWidth: vi.fn<typeof trackWidth>() }))
vi.mock(import('./tumbleSound'), () => ({
  playHorseGallop: vi.fn<typeof playHorseGallop>(),
}))
vi.mock(import('./math'), async (importOriginal) => ({
  ...(await importOriginal()),
  prefersReducedMotion: vi.fn<() => boolean>(() => false),
}))

type FrameFn = (now: number) => void

const HORSE_WIDTH = 500
const STAGE_WIDTH = 1000
const START = 1000

const setup = (): {
  frames: Array<FrameFn>
  ground: HTMLElement
  stop: ReturnType<typeof vi.fn<() => void>>
} => {
  const frames: Array<FrameFn> = []
  vi.stubGlobal('requestAnimationFrame', (frame: FrameFn) => frames.push(frame))
  vi.spyOn(performance, 'now').mockReturnValue(START)
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(
    HORSE_WIDTH
  )
  const stop = vi.fn<() => void>()
  vi.mocked(trackWidth).mockReturnValue({ stop, width: () => STAGE_WIDTH })
  const ground = document.createElement('div')
  document.body.append(ground)
  onTestFinished(() => {
    ground.remove()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.clearAllMocks()
  })
  return { frames, ground, stop }
}

// Runs the next queued frame at `t` of the way through the 3.4s ride.
const stepTo = (frames: Array<FrameFn>, t: number): void => {
  const frame = frames.shift()
  if (frame) {
    frame(START + t * 3400)
  }
}

const finish = (frames: Array<FrameFn>): void => {
  stepTo(frames, 1)
}

const horseIn = (ground: HTMLElement): HTMLElement =>
  ground.querySelector<HTMLElement>('.lr-horse') ??
  expect.unreachable('no horse on the ground')

const herdSize = (ground: HTMLElement): number =>
  ground.querySelectorAll('.lr-horse').length

describe('spawnHorse', () => {
  it('gallops the sprite across the ground to its own sound', () => {
    const { frames, ground } = setup()
    spawnHorse('/horse.svg', { el: ground, onFooter: false })
    const horse = horseIn(ground)
    expect(horse.classList.contains('is-footer')).toBe(false)
    expect(horse.style.maskImage).toBe('url("/horse.svg")')
    expect(playHorseGallop).toHaveBeenCalledExactlyOnceWith(3.4)
    stepTo(frames, 0.5)
    expect(horse.style.transform).toBe('translate3d(500.0px, 0, 0)')
    finish(frames)
  })

  it('cleans up and calls onDone once the ride is over', () => {
    const { frames, ground, stop } = setup()
    const onDone = vi.fn<() => void>()
    spawnHorse('/horse.svg', { el: ground, onFooter: false }, onDone)
    stepTo(frames, 0.5)
    expect(onDone).not.toHaveBeenCalled()
    finish(frames)
    expect(herdSize(ground)).toBe(0)
    expect(stop).toHaveBeenCalledOnce()
    expect(onDone).toHaveBeenCalledOnce()
    expect(frames).toHaveLength(0)
  })

  it('marks a footer horse', () => {
    const { frames, ground } = setup()
    spawnHorse('/horse.svg', { el: ground, onFooter: true })
    expect(horseIn(ground).classList.contains('is-footer')).toBe(true)
    finish(frames)
    expect(herdSize(ground)).toBe(0)
  })

  it('kicks up dust only while on stage, spaced out over the ride', () => {
    const { frames, ground } = setup()
    spawnHorse('/horse.svg', { el: ground, onFooter: false })
    // Still mostly off the left edge.
    stepTo(frames, 0.06)
    expect(puffDust).not.toHaveBeenCalled()
    stepTo(frames, 0.2)
    expect(puffDust).toHaveBeenCalledExactlyOnceWith(ground, 50, 0.6)
    // Too soon after the last puff.
    stepTo(frames, 0.22)
    expect(puffDust).toHaveBeenCalledOnce()
    // Off the right edge.
    stepTo(frames, 0.9)
    expect(puffDust).toHaveBeenCalledOnce()
    finish(frames)
  })

  it('lets only one horse ride at a time', async () => {
    const { frames, ground } = setup()
    spawnHorse('/horse.svg', { el: ground, onFooter: false })
    const second = vi.fn<() => void>()
    spawnHorse('/horse.svg', { el: ground, onFooter: false }, second)
    spawnHorse('/horse.svg', { el: ground, onFooter: false })
    expect(herdSize(ground)).toBe(1)
    expect(second).not.toHaveBeenCalled()
    await Promise.resolve()
    expect(second).toHaveBeenCalledOnce()
    finish(frames)

    spawnHorse('/horse.svg', { el: ground, onFooter: false })
    expect(herdSize(ground)).toBe(1)
    finish(frames)
  })

  it('stays in the barn for reduced motion', async () => {
    const { ground } = setup()
    vi.mocked(prefersReducedMotion).mockReturnValue(true)
    onTestFinished(() => {
      vi.mocked(prefersReducedMotion).mockReturnValue(false)
    })
    const onDone = vi.fn<() => void>()
    spawnHorse('/horse.svg', { el: ground, onFooter: false }, onDone)
    spawnHorse('/horse.svg', { el: ground, onFooter: false })
    await Promise.resolve()
    expect(onDone).toHaveBeenCalledOnce()
    expect(herdSize(ground)).toBe(0)
    expect(playHorseGallop).not.toHaveBeenCalled()
  })
})

const withDesert = (top: number, bottom: number): HTMLElement => {
  const desert = document.createElement('div')
  desert.className = 'lr-desert'
  vi.spyOn(desert, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({ height: bottom - top, y: top })
  )
  vi.stubGlobal('innerHeight', 800)
  document.body.append(desert)
  onTestFinished(() => {
    desert.remove()
    vi.unstubAllGlobals()
  })
  return desert
}

describe('pickGround', () => {
  it('falls back when there is no desert', () => {
    const fallback = document.createElement('div')
    expect(pickGround(fallback)).toStrictEqual({
      el: fallback,
      onFooter: false,
    })
  })

  it('uses the footer desert when it is fully on screen', () => {
    const desert = withDesert(500, 700)
    expect(pickGround(document.body)).toStrictEqual({
      el: desert,
      onFooter: true,
    })
  })

  it.each([
    [-10, 200],
    [700, 900],
  ])('falls back when the desert spans %d to %d', (top, bottom) => {
    withDesert(top, bottom)
    expect(pickGround(document.body).onFooter).toBe(false)
  })
})
