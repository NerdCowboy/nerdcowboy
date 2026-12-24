// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { initThemeMenu } from './themeMenu'

const MARKUP = `
  <div data-theme-menu>
    <button type="button" data-theme-toggle aria-expanded="false" aria-label="Color theme"></button>
    <ul role="menu" hidden>
      <li role="none"><button type="button" role="menuitemradio" data-theme-choice="light" tabindex="-1">Light</button></li>
      <li role="none"><button type="button" role="menuitemradio" data-theme-choice="dark" tabindex="-1">Dark</button></li>
      <li role="none"><button type="button" role="menuitemradio" data-theme-choice="system" tabindex="-1">System</button></li>
    </ul>
  </div>
  <button type="button" data-outside>Elsewhere</button>
`

const BACKGROUNDS: Record<string, string> = {
  '--bg dark': ' #171311 ',
  '--bg light': ' #f4ead8 ',
}

const must = <T>(found: T | null): T => {
  if (found === null) {
    throw new Error('missing fixture element')
  }
  return found
}

const button = (selector: string): HTMLButtonElement =>
  must(document.querySelector<HTMLButtonElement>(selector))

const key = (target: Element, name: string): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', {
    bubbles: true,
    cancelable: true,
    key: name,
  })
  target.dispatchEvent(event)
  return event
}

const setup = (
  stored: string | null,
  dark = false
): {
  items: Array<HTMLButtonElement>
  media: EventTarget & { matches: boolean }
  menu: HTMLElement
  meta: HTMLMetaElement
  outside: HTMLButtonElement
  root: HTMLElement
  toggle: HTMLButtonElement
} => {
  localStorage.clear()
  if (stored !== null) {
    localStorage.setItem('theme', stored)
  }
  const media = Object.assign(new EventTarget(), { matches: dark })
  vi.stubGlobal('matchMedia', () => media)
  vi.stubGlobal('getComputedStyle', (element: HTMLElement) => ({
    getPropertyValue: (name: string): string =>
      BACKGROUNDS[`${name} ${String(element.dataset.theme)}`],
  }))
  onTestFinished(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })
  document.head.innerHTML = '<meta name="theme-color" content="">'
  document.body.innerHTML = MARKUP
  initThemeMenu()
  return {
    items: [
      ...document.querySelectorAll<HTMLButtonElement>('[role=menuitemradio]'),
    ],
    media,
    menu: must(document.querySelector<HTMLElement>('[role="menu"]')),
    meta: must(document.querySelector<HTMLMetaElement>('meta')),
    outside: button('[data-outside]'),
    root: must(document.querySelector<HTMLElement>('[data-theme-menu]')),
    toggle: button('[data-theme-toggle]'),
  }
}

const checked = (items: Array<HTMLButtonElement>): Array<string | null> =>
  items.map((item) => item.getAttribute('aria-checked'))

const OPEN = { expanded: 'true', hidden: false }
const CLOSED = { expanded: 'false', hidden: true }

const openState = (
  toggle: HTMLButtonElement,
  menu: HTMLElement
): { expanded: string | null; hidden: boolean } => ({
  expanded: toggle.getAttribute('aria-expanded'),
  hidden: menu.hidden === true,
})

const focusOut = (root: HTMLElement, next: Element | null): void => {
  root.dispatchEvent(
    new FocusEvent('focusout', { bubbles: true, relatedTarget: next })
  )
}

describe('initThemeMenu setup', () => {
  it('applies the stored theme, label, checked item and theme-color', () => {
    const { items, meta, toggle } = setup('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(meta.content).toBe('#171311')
    expect(toggle.getAttribute('aria-label')).toBe('Color theme: Dark')
    expect(checked(items)).toStrictEqual(['false', 'true', 'false'])
  })

  it('resolves system from the media query when nothing is stored', () => {
    const { items, meta, toggle } = setup(null, true)
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(meta.content).toBe('#171311')
    expect(toggle.getAttribute('aria-label')).toBe('Color theme: System')
    expect(checked(items)).toStrictEqual(['false', 'false', 'true'])
  })

  it('still applies the theme when the menu markup is missing', () => {
    vi.stubGlobal('matchMedia', () => new EventTarget())
    onTestFinished(() => {
      vi.unstubAllGlobals()
      localStorage.clear()
    })
    localStorage.setItem('theme', 'light')
    document.head.innerHTML = ''
    document.body.innerHTML = '<div data-theme-menu></div>'
    initThemeMenu()
    expect(document.documentElement.dataset.theme).toBe('light')
    document.body.innerHTML = ''
    document.documentElement.dataset.theme = 'dark'
    initThemeMenu()
    expect(document.documentElement.dataset.theme).toBe('light')
  })
})

describe('theme menu toggle', () => {
  it('opens on click with focus on the checked item, and closes on a second click', () => {
    const { items, menu, toggle } = setup('dark')
    toggle.click()
    expect(openState(toggle, menu)).toStrictEqual(OPEN)
    expect(document.activeElement).toBe(items[1])
    toggle.click()
    expect(openState(toggle, menu)).toStrictEqual(CLOSED)
    expect(document.activeElement).toBe(toggle)
  })

  it('opens on ArrowDown at the checked item and on ArrowUp at the last item', () => {
    const { items, menu, toggle } = setup('light')
    expect(key(toggle, 'ArrowDown').defaultPrevented).toBe(true)
    expect(openState(toggle, menu)).toStrictEqual(OPEN)
    expect(document.activeElement).toBe(items[0])
    key(items[0], 'Escape')
    expect(key(toggle, 'ArrowUp').defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(items[2])
  })

  it('leaves other keys to the browser, so Enter and Space click natively', () => {
    const { menu, toggle } = setup(null)
    expect(key(toggle, 'Enter').defaultPrevented).toBe(false)
    expect(key(toggle, ' ').defaultPrevented).toBe(false)
    expect(menu.hidden).toBe(true)
  })

  it('focuses the first item when no item is checked', () => {
    const { items, toggle } = setup('dark')
    for (const item of items) {
      item.setAttribute('aria-checked', 'false')
    }
    toggle.click()
    expect(document.activeElement).toBe(items[0])
  })
})

describe('theme menu keyboard', () => {
  it('moves focus with the arrow keys, wrapping at both ends', () => {
    const { items, toggle } = setup('light')
    toggle.click()
    expect(key(items[0], 'ArrowDown').defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(items[1])
    key(items[1], 'ArrowDown')
    key(items[2], 'ArrowDown')
    expect(document.activeElement).toBe(items[0])
    expect(key(items[0], 'ArrowUp').defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(items[2])
  })

  it('jumps to the first and last items with Home and End', () => {
    const { items, toggle } = setup('dark')
    toggle.click()
    expect(key(items[1], 'Home').defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(items[0])
    expect(key(items[0], 'End').defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(items[2])
  })

  it('closes on Escape and returns focus to the toggle', () => {
    const { items, menu, toggle } = setup('light')
    toggle.click()
    expect(key(items[0], 'Escape').defaultPrevented).toBe(true)
    expect(openState(toggle, menu)).toStrictEqual(CLOSED)
    expect(document.activeElement).toBe(toggle)
  })

  it('closes on Tab without stealing focus back', () => {
    const { items, menu, toggle } = setup('light')
    toggle.click()
    expect(key(items[0], 'Tab').defaultPrevented).toBe(false)
    expect(openState(toggle, menu)).toStrictEqual(CLOSED)
    expect(document.activeElement).toBe(items[0])
  })

  it('ignores other keys and Escape once already closed', () => {
    const { items, menu, toggle } = setup('light')
    toggle.click()
    expect(key(items[0], 'a').defaultPrevented).toBe(false)
    expect(openState(toggle, menu)).toStrictEqual(OPEN)
    key(items[0], 'Escape')
    toggle.blur()
    key(items[0], 'Escape')
    expect(document.activeElement).not.toBe(toggle)
  })
})

describe('theme menu selection', () => {
  it('stores the choice, updates checks, label and theme-color, then closes', () => {
    const { items, meta, toggle } = setup('light')
    toggle.click()
    items[1].click()
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(meta.content).toBe('#171311')
    expect(checked(items)).toStrictEqual(['false', 'true', 'false'])
    expect(toggle.getAttribute('aria-label')).toBe('Color theme: Dark')
  })

  it('closes after a pick and returns focus to the toggle', () => {
    const { items, menu, toggle } = setup('light')
    toggle.click()
    items[0].click()
    expect(openState(toggle, menu)).toStrictEqual(CLOSED)
    expect(document.activeElement).toBe(toggle)
  })

  it('forgets the stored choice when picking system', () => {
    const { items, toggle } = setup('dark')
    toggle.click()
    items[2].click()
    expect(localStorage.getItem('theme')).toBeNull()
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(toggle.getAttribute('aria-label')).toBe('Color theme: System')
  })
})

describe('theme menu dismissal', () => {
  it('closes when focus leaves for an element outside', () => {
    const { menu, outside, root, toggle } = setup('light')
    toggle.click()
    focusOut(root, outside)
    expect(openState(toggle, menu)).toStrictEqual(CLOSED)
  })

  it('stays open when focus moves within or to nowhere (a pointer press)', () => {
    const { items, menu, root, toggle } = setup('light')
    toggle.click()
    focusOut(root, items[2])
    focusOut(root, null)
    expect(openState(toggle, menu)).toStrictEqual(OPEN)
  })

  it('closes on a pointer press outside but not inside', () => {
    const { items, menu, outside, toggle } = setup('light')
    toggle.click()
    items[1].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    expect(openState(toggle, menu)).toStrictEqual(OPEN)
    outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    expect(openState(toggle, menu)).toStrictEqual(CLOSED)
    expect(document.activeElement).not.toBe(toggle)
  })
})

describe('theme menu system following', () => {
  it('re-resolves on a system change while following the system', () => {
    const { media, meta } = setup(null)
    expect(document.documentElement.dataset.theme).toBe('light')
    media.matches = true
    media.dispatchEvent(new Event('change'))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(meta.content).toBe('#171311')
  })
})
