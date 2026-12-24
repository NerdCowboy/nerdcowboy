// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { initDusk } from '../lariat/dusk'
import { prefersReducedMotion } from '../lariat/math'
import { rollWeedOn } from '../lariat/rollWeed'
import { initCampfire } from './campfire'
import { initFooterScene } from './footerScene'
import { initNightSky } from './nightSky'

vi.mock(import('../lariat/dusk'), () => ({
  initDusk: vi.fn<typeof initDusk>(),
}))
vi.mock(import('../lariat/math'), () => ({
  prefersReducedMotion: vi.fn<() => boolean>(() => false),
}))
vi.mock(import('../lariat/rollWeed'), () => ({
  rollWeedOn: vi.fn<typeof rollWeedOn>(),
}))
vi.mock(import('./campfire'), () => ({
  initCampfire: vi.fn<typeof initCampfire>(),
}))
vi.mock(import('./nightSky'), () => ({
  initNightSky: vi.fn<typeof initNightSky>(),
}))

const CACTUS = '<g data-waving-cactus><rect class="lr-cactus-hit"></rect></g>'
const DESERT = `<div class="lr-desert"><svg>${CACTUS}</svg><div data-tumble></div></div>`

type Options = Parameters<typeof rollWeedOn>[2]

const must = <T>(found: T | null): T => {
  if (found === null) {
    throw new Error('missing fixture element')
  }
  return found
}

const mount = (inner: string): HTMLElement => {
  onTestFinished(() => {
    vi.resetAllMocks()
  })
  document.body.innerHTML = `<footer class="lr-footer">${inner}</footer>`
  initFooterScene()
  return must(document.querySelector<HTMLElement>('.lr-footer'))
}

// Mounts the full footer and returns the tumble starter handed to initDusk.
const mountTumble = (): {
  cancel: ReturnType<typeof vi.fn<() => void>>
  footer: HTMLElement
  options: () => Options
  roll: (onDone: () => void) => void
  tumble: HTMLElement
} => {
  const cancel = vi.fn<() => void>()
  vi.mocked(rollWeedOn).mockReturnValue(cancel)
  const footer = mount(DESERT)
  const [[, roll]] = vi.mocked(initDusk).mock.calls
  return {
    cancel,
    footer,
    options: (): Options => {
      const [lastCall] = vi.mocked(rollWeedOn).mock.calls.slice(-1)
      return lastCall[2]
    },
    roll,
    tumble: must(footer.querySelector<HTMLElement>('[data-tumble]')),
  }
}

// Runs a roll callback, failing loudly if footerScene didn't pass one.
const fire = (handler: (() => void) | null = null): void => {
  must(handler)()
}

const pagehide = (): void => {
  globalThis.dispatchEvent(new Event('pagehide'))
}

describe('initFooterScene wiring', () => {
  it('does nothing on a page without the footer', () => {
    document.body.innerHTML = ''
    initFooterScene()
    expect(initCampfire).not.toHaveBeenCalled()
    expect(initNightSky).not.toHaveBeenCalled()
    expect(initDusk).not.toHaveBeenCalled()
  })

  it('lights the campfire, the night sky and dusk on the footer', () => {
    const footer = mount(DESERT)
    expect(initCampfire).toHaveBeenCalledExactlyOnceWith(footer)
    expect(initNightSky).toHaveBeenCalledExactlyOnceWith(footer)
    expect(initDusk).toHaveBeenCalledExactlyOnceWith(
      footer,
      expect.any(Function)
    )
  })

  it('skips dusk without a tumbleweed or a desert stage', () => {
    mount('<div class="lr-desert"></div>')
    mount('<div data-tumble></div>')
    expect(initDusk).not.toHaveBeenCalled()
    expect(initCampfire).toHaveBeenCalledTimes(2)
  })
})

const hover = (footer: HTMLElement): SVGGElement => {
  must(footer.querySelector('.lr-cactus-hit')).dispatchEvent(
    new Event('pointerenter')
  )
  return must(footer.querySelector<SVGGElement>('[data-waving-cactus]'))
}

describe('footer cactus', () => {
  it('waves on hover until its animation ends', () => {
    const cactus = hover(mount(DESERT))
    expect(cactus.classList.contains('is-waving')).toBe(true)
    cactus.dispatchEvent(new Event('animationend'))
    expect(cactus.classList.contains('is-waving')).toBe(false)
  })

  it('stays still when motion is reduced', () => {
    const footer = mount(DESERT)
    vi.mocked(prefersReducedMotion).mockReturnValue(true)
    expect(hover(footer).classList.contains('is-waving')).toBe(false)
  })

  it('needs both the cactus and its hit area', () => {
    mount('<g data-waving-cactus></g>')
    const footer = mount('<rect class="lr-cactus-hit"></rect>')
    must(footer.querySelector('.lr-cactus-hit')).dispatchEvent(
      new Event('pointerenter')
    )
    expect(footer.querySelector('.is-waving')).toBeNull()
    expect(initCampfire).toHaveBeenCalledTimes(2)
  })
})

describe('footer tumbleweed', () => {
  it('rolls across the footer, marking the weed while it rolls', () => {
    const { footer, options, roll, tumble } = mountTumble()
    const onDone = vi.fn<() => void>()
    roll(onDone)
    expect(rollWeedOn).toHaveBeenCalledExactlyOnceWith(
      footer.querySelector('.lr-desert'),
      tumble,
      expect.objectContaining({ loudness: 0.6, size: 34, widthOf: footer })
    )
    fire(options().onStart)
    expect(tumble.classList.contains('is-rolling')).toBe(true)
    fire(options().onEnd)
    expect(tumble.classList.contains('is-rolling')).toBe(false)
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('sizes the roll from the laid-out weed', () => {
    const { options, roll, tumble } = mountTumble()
    Object.defineProperty(tumble, 'offsetWidth', { value: 40 })
    roll(vi.fn<() => void>())
    expect(options().size).toBe(40)
  })

  it('declines a second roll while one is underway, then allows the next', () => {
    const { options, roll } = mountTumble()
    roll(vi.fn<() => void>())
    const declined = vi.fn<() => void>()
    roll(declined)
    expect(declined).toHaveBeenCalledOnce()
    expect(rollWeedOn).toHaveBeenCalledOnce()
    fire(options().onEnd)
    roll(vi.fn<() => void>())
    expect(rollWeedOn).toHaveBeenCalledTimes(2)
  })

  it('finishes straight away when motion is reduced', () => {
    const { roll } = mountTumble()
    vi.mocked(prefersReducedMotion).mockReturnValue(true)
    const onDone = vi.fn<() => void>()
    roll(onDone)
    expect(onDone).toHaveBeenCalledOnce()
    expect(rollWeedOn).not.toHaveBeenCalled()
  })
})

describe('footer tumbleweed on pagehide', () => {
  it('cancels a roll in progress, but not a finished one', () => {
    const { cancel, options, roll } = mountTumble()
    pagehide()
    roll(vi.fn<() => void>())
    pagehide()
    expect(cancel).toHaveBeenCalledOnce()
    fire(options().onEnd)
    pagehide()
    expect(cancel).toHaveBeenCalledOnce()
  })

  it('forgets a roll that ended before rollWeedOn returned', () => {
    const { cancel, roll } = mountTumble()
    vi.mocked(rollWeedOn).mockImplementation((_stage, _weed, { onEnd }) => {
      fire(onEnd)
      return cancel
    })
    const onDone = vi.fn<() => void>()
    roll(onDone)
    expect(onDone).toHaveBeenCalledOnce()
    pagehide()
    expect(cancel).not.toHaveBeenCalled()
    roll(vi.fn<() => void>())
    expect(rollWeedOn).toHaveBeenCalledTimes(2)
  })

  it('has nothing to cancel while rollWeedOn is still starting', () => {
    const { cancel, roll } = mountTumble()
    vi.mocked(rollWeedOn).mockImplementationOnce(() => {
      pagehide()
      return cancel
    })
    roll(vi.fn<() => void>())
    expect(cancel).not.toHaveBeenCalled()
    pagehide()
    expect(cancel).toHaveBeenCalledOnce()
  })
})
