// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { prefersReducedMotion } from '../lariat/math'
import { initCampfire } from './campfire'

vi.mock(import('../lariat/math'), () => ({
  prefersReducedMotion: vi.fn<() => boolean>(() => false),
}))

const FOOTER = `
  <div class="lr-desert"><svg class="lr-campfire"></svg></div>
  <audio data-campfire-audio loop preload="none"></audio>
`

const must = <T>(found: T | null): T => {
  if (found === null) {
    throw new Error('missing fixture element')
  }
  return found
}

const mount = (markup: string): HTMLElement => {
  const footer = document.createElement('footer')
  footer.innerHTML = markup
  document.body.replaceChildren(footer)
  initCampfire(footer)
  return footer
}

const stoke = (footer: HTMLElement): Array<HTMLElement> => {
  must(footer.querySelector('.lr-campfire')).dispatchEvent(
    new MouseEvent('click', { bubbles: true })
  )
  return [...footer.querySelectorAll<HTMLElement>('.lr-ember')]
}

const randomly = (value: number): void => {
  const random = vi.spyOn(Math, 'random').mockReturnValue(value)
  onTestFinished(() => {
    random.mockRestore()
    vi.mocked(prefersReducedMotion).mockReturnValue(false)
  })
}

describe('initCampfire embers', () => {
  it('sends 9 to 15 embers up from the desert on each stoke', () => {
    randomly(0)
    const footer = mount(FOOTER)
    const low = stoke(footer)
    expect(low).toHaveLength(9)
    expect(low[0].parentElement).toBe(footer.querySelector('.lr-desert'))
    randomly(0.999)
    expect(stoke(footer)).toHaveLength(9 + 15)
  })

  it('scatters each ember with its own drift, size and timing', () => {
    randomly(0)
    const [ember] = stoke(mount(FOOTER))
    expect(ember.style.getPropertyValue('--x')).toBe('-0.8rem')
    expect(ember.style.getPropertyValue('--dx')).toBe('-2rem')
    expect(ember.style.getPropertyValue('--dy')).toBe('-3rem')
    expect(ember.style.getPropertyValue('--size')).toBe('0.12rem')
    expect([
      ember.style.animationDuration,
      ember.style.animationDelay,
    ]).toStrictEqual(['1.3s', '0s'])
  })

  it('removes each ember once its animation ends', () => {
    randomly(0)
    const footer = mount(FOOTER)
    const [first, ...rest] = stoke(footer)
    first.dispatchEvent(new Event('animationend'))
    expect(first.isConnected).toBe(false)
    expect(footer.querySelectorAll('.lr-ember')).toHaveLength(rest.length)
  })

  it('sends no embers when motion is reduced', () => {
    randomly(0)
    vi.mocked(prefersReducedMotion).mockReturnValue(true)
    expect(stoke(mount(FOOTER))).toHaveLength(0)
  })

  it('ignores the campfire when the desert is missing', () => {
    const footer = mount('<svg class="lr-campfire"></svg>')
    expect(stoke(footer)).toHaveLength(0)
    expect(footer.children).toHaveLength(1)
  })

  it('ignores a desert without a campfire', () => {
    const footer = mount('<div class="lr-desert"></div>')
    expect(must(footer.querySelector('.lr-desert')).children).toHaveLength(0)
  })
})

describe('initCampfire audio', () => {
  it('binds the footer audio so hovering lights the fire', () => {
    const footer = document.createElement('footer')
    footer.innerHTML = FOOTER
    const audio = must(footer.querySelector('audio'))
    const play = vi
      .spyOn(audio, 'play')
      .mockRejectedValue(new Error('NotAllowedError'))
    initCampfire(footer)
    footer.dispatchEvent(
      new PointerEvent('pointerenter', { pointerType: 'mouse' })
    )
    expect(play).toHaveBeenCalledOnce()
    expect(audio.volume).toBe(0)
  })

  it('works without an audio element', () => {
    randomly(0)
    const footer = mount(
      '<div class="lr-desert"><svg class="lr-campfire"></svg></div>'
    )
    expect(stoke(footer)).toHaveLength(9)
  })
})
