// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { initDusk } from './dusk'
import { spawnDustDevil } from './dustDevil'
import { spawnHorse } from './horseRide'

vi.mock(import('./dustDevil'), () => ({
  spawnDustDevil: vi.fn<typeof spawnDustDevil>(),
}))
vi.mock(import('./horseRide'), () => ({
  spawnHorse: vi.fn<typeof spawnHorse>(),
}))

const GAP = 3500

interface Footer {
  button: HTMLButtonElement
  desert: HTMLElement
  footer: HTMLElement
  star: HTMLElement
  startTumble: ReturnType<typeof vi.fn<(onDone: () => void) => void>>
}

interface Markup {
  sprite: boolean
  star: boolean
}

const FULL: Markup = { sprite: true, star: true }

const setup = (markup: Markup): Footer => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const footer = document.createElement('footer')
  const desert = document.createElement('div')
  desert.className = 'lr-desert'
  if (markup.sprite) {
    desert.dataset.horseSrc = '/horse.svg'
  }
  const star = document.createElement('div')
  star.className = 'lr-shooting-star'
  const button = document.createElement('button')
  footer.append(desert, button)
  if (markup.star) {
    footer.append(star)
  }
  document.body.append(footer)
  const startTumble = vi.fn<(onDone: () => void) => void>()
  initDusk(footer, startTumble)
  onTestFinished(() => {
    footer.remove()
    vi.useRealTimers()
    vi.clearAllMocks()
  })
  return { button, desert, footer, star, startTumble }
}

const enter = ({ footer }: Footer): void => {
  footer.dispatchEvent(new Event('mouseenter'))
}

const leave = ({ footer }: Footer): void => {
  footer.dispatchEvent(new Event('mouseleave'))
}

const must = <T>(value: T): NonNullable<T> =>
  value ?? expect.unreachable('treat never finished')

// Each treat's onDone, from its most recent call.
const finishTumble = ({ startTumble }: Footer): void => {
  const [onDone] = must(startTumble.mock.lastCall)
  onDone()
}

const finishHorse = (): void => {
  const call = must(vi.mocked(spawnHorse).mock.lastCall)
  must(call[2])()
}

const finishDevil = (): void => {
  const [, onDone] = must(vi.mocked(spawnDustDevil).mock.lastCall)
  must(onDone)()
}

// Hovers and plays every treat through to the shooting star.
const playAll = (dusk: Footer): void => {
  enter(dusk)
  vi.advanceTimersByTime(GAP)
  finishTumble(dusk)
  vi.advanceTimersByTime(GAP)
  finishHorse()
  vi.advanceTimersByTime(GAP)
  finishDevil()
  vi.advanceTimersByTime(GAP)
}

describe('initDusk', () => {
  it('does nothing without a desert', () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    onTestFinished(() => {
      vi.useRealTimers()
    })
    const footer = document.createElement('footer')
    const startTumble = vi.fn<(onDone: () => void) => void>()
    initDusk(footer, startTumble)
    footer.dispatchEvent(new Event('mouseenter'))
    vi.advanceTimersByTime(60_000)
    expect(startTumble).not.toHaveBeenCalled()
  })

  it('starts the tumbleweed after a pause on hover', () => {
    const dusk = setup(FULL)
    enter(dusk)
    vi.advanceTimersByTime(GAP - 1)
    expect(dusk.startTumble).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(dusk.startTumble).toHaveBeenCalledOnce()
  })

  it('rides the footer horse a gap after the tumbleweed', () => {
    const dusk = setup(FULL)
    enter(dusk)
    vi.advanceTimersByTime(GAP)
    finishTumble(dusk)
    vi.advanceTimersByTime(GAP - 1)
    expect(spawnHorse).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(spawnHorse).toHaveBeenCalledExactlyOnceWith(
      '/horse.svg',
      { el: dusk.desert, onFooter: true },
      expect.any(Function)
    )
  })

  it('spins up the dust devil a gap after the horse', () => {
    const dusk = setup(FULL)
    enter(dusk)
    vi.advanceTimersByTime(GAP)
    finishTumble(dusk)
    vi.advanceTimersByTime(GAP)
    finishHorse()
    vi.advanceTimersByTime(GAP)
    expect(spawnDustDevil).toHaveBeenCalledExactlyOnceWith(
      dusk.desert,
      expect.any(Function)
    )
  })

  it('ends on a shooting star, then can play again', () => {
    const dusk = setup(FULL)
    playAll(dusk)
    expect(dusk.star.classList.contains('is-shooting')).toBe(true)
    dusk.star.dispatchEvent(new Event('animationend'))
    expect(dusk.star.classList.contains('is-shooting')).toBe(false)
    vi.advanceTimersByTime(GAP)
    expect(dusk.startTumble).toHaveBeenCalledOnce()
    leave(dusk)
    enter(dusk)
    vi.advanceTimersByTime(GAP)
    expect(dusk.startTumble).toHaveBeenCalledTimes(2)
  })

  it('goes straight to the dust devil without a horse sprite', () => {
    const dusk = setup({ sprite: false, star: true })
    enter(dusk)
    vi.advanceTimersByTime(GAP)
    finishTumble(dusk)
    vi.advanceTimersByTime(GAP)
    expect(spawnHorse).not.toHaveBeenCalled()
    expect(spawnDustDevil).toHaveBeenCalledOnce()
  })

  it('finishes quietly without a shooting star', () => {
    const dusk = setup({ sprite: true, star: false })
    playAll(dusk)
    leave(dusk)
    enter(dusk)
    vi.advanceTimersByTime(GAP)
    expect(dusk.startTumble).toHaveBeenCalledTimes(2)
  })
})
