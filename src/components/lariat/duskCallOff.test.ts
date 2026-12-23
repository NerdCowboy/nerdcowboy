// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { initDusk } from './dusk'
import type { spawnDustDevil } from './dustDevil'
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
  footer: HTMLElement
  outside: HTMLButtonElement
  startTumble: ReturnType<typeof vi.fn<(onDone: () => void) => void>>
}

const setup = (): Footer => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const footer = document.createElement('footer')
  const desert = document.createElement('div')
  desert.className = 'lr-desert'
  desert.dataset.horseSrc = '/horse.svg'
  const button = document.createElement('button')
  const outside = document.createElement('button')
  footer.append(desert, button)
  document.body.append(footer, outside)
  const startTumble = vi.fn<(onDone: () => void) => void>()
  initDusk(footer, startTumble)
  onTestFinished(() => {
    footer.remove()
    outside.remove()
    vi.useRealTimers()
    vi.clearAllMocks()
  })
  return { button, footer, outside, startTumble }
}

const fire = ({ footer }: Footer, type: string): void => {
  footer.dispatchEvent(new Event(type))
}

const finishTumble = ({ startTumble }: Footer): void => {
  for (const [onDone] of startTumble.mock.calls) {
    onDone()
  }
}

describe('initDusk calling off', () => {
  it('starts only one sequence while hovered and focused', () => {
    const dusk = setup()
    fire(dusk, 'mouseenter')
    fire(dusk, 'focusin')
    vi.advanceTimersByTime(GAP)
    expect(dusk.startTumble).toHaveBeenCalledOnce()
  })

  it('calls off a pending treat when the pointer leaves', () => {
    const dusk = setup()
    fire(dusk, 'mouseenter')
    fire(dusk, 'mouseleave')
    vi.advanceTimersByTime(GAP)
    expect(dusk.startTumble).not.toHaveBeenCalled()
    fire(dusk, 'mouseenter')
    vi.advanceTimersByTime(GAP)
    expect(dusk.startTumble).toHaveBeenCalledOnce()
  })

  it('keeps going while focus stays in the footer', () => {
    const dusk = setup()
    fire(dusk, 'focusin')
    fire(dusk, 'mouseenter')
    fire(dusk, 'mouseleave')
    dusk.button.focus()
    fire(dusk, 'focusout')
    vi.advanceTimersByTime(GAP)
    expect(dusk.startTumble).toHaveBeenCalledOnce()
  })

  it('calls off once focus has left the footer', () => {
    const dusk = setup()
    fire(dusk, 'focusin')
    dusk.outside.focus()
    fire(dusk, 'focusout')
    vi.advanceTimersByTime(GAP)
    expect(dusk.startTumble).not.toHaveBeenCalled()
  })

  it('calls off on pagehide', () => {
    const dusk = setup()
    fire(dusk, 'mouseenter')
    globalThis.dispatchEvent(new Event('pagehide'))
    vi.advanceTimersByTime(GAP)
    expect(dusk.startTumble).not.toHaveBeenCalled()
  })

  it('lets a treat in flight finish, then stops the sequence', () => {
    const dusk = setup()
    fire(dusk, 'mouseenter')
    vi.advanceTimersByTime(GAP)
    fire(dusk, 'mouseleave')
    finishTumble(dusk)
    vi.advanceTimersByTime(GAP)
    expect(spawnHorse).not.toHaveBeenCalled()
    fire(dusk, 'mouseenter')
    vi.advanceTimersByTime(GAP)
    expect(dusk.startTumble).toHaveBeenCalledTimes(2)
  })

  it('does not ride out when a treat reports done twice, then is left', () => {
    const dusk = setup()
    dusk.startTumble.mockImplementation((onDone) => {
      onDone()
      onDone()
    })
    fire(dusk, 'mouseenter')
    vi.advanceTimersByTime(GAP)
    fire(dusk, 'mouseleave')
    vi.advanceTimersByTime(GAP)
    expect(spawnHorse).not.toHaveBeenCalled()
  })
})
