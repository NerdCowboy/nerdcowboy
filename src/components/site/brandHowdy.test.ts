// @vitest-environment happy-dom
// @vitest-environment-options {"url": "https://nerdcowboy.com/"}
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { initBrandHowdy } from './brandHowdy'

const setup = (path: string): HTMLAnchorElement => {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  globalThis.history.replaceState(null, '', path)
  document.body.innerHTML = '<a href="/" class="lr-brand">Nerd Cowboy</a>'
  initBrandHowdy()
  const brand = document.querySelector<HTMLAnchorElement>('.lr-brand')
  if (brand === null) {
    throw new Error('missing brand')
  }
  return brand
}

const click = (brand: HTMLAnchorElement): MouseEvent => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true })
  brand.dispatchEvent(event)
  return event
}

describe('initBrandHowdy', () => {
  it('tips the hat on the home page instead of reloading it', () => {
    const brand = setup('/')
    expect(click(brand).defaultPrevented).toBe(true)
    expect(brand.classList.contains('is-howdy')).toBe(true)
    vi.advanceTimersByTime(1799)
    expect(brand.classList.contains('is-howdy')).toBe(true)
    vi.advanceTimersByTime(1)
    expect(brand.classList.contains('is-howdy')).toBe(false)
  })

  it('lets the link navigate home from other pages', () => {
    const brand = setup('/blog/some-post')
    expect(click(brand).defaultPrevented).toBe(false)
    expect(brand.classList.contains('is-howdy')).toBe(true)
  })

  it('restarts the animation and its timer on rapid clicks', () => {
    const brand = setup('/')
    const reflow = vi.spyOn(brand, 'getBoundingClientRect')
    const removals: Array<boolean> = []
    const remove = brand.classList.remove.bind(brand.classList)
    vi.spyOn(brand.classList, 'remove').mockImplementation((name) => {
      removals.push(brand.classList.contains(name))
      remove(name)
    })
    click(brand)
    vi.advanceTimersByTime(1000)
    click(brand)
    expect(removals).toStrictEqual([false, true])
    expect(reflow).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(1000)
    expect(brand.classList.contains('is-howdy')).toBe(true)
    vi.advanceTimersByTime(800)
    expect(brand.classList.contains('is-howdy')).toBe(false)
  })

  it('does nothing without a brand link', () => {
    const link = document.createElement('a')
    link.href = '/'
    document.body.replaceChildren(link)
    initBrandHowdy()
    expect(click(link).defaultPrevented).toBe(false)
    expect(link.classList.contains('is-howdy')).toBe(false)
  })
})
