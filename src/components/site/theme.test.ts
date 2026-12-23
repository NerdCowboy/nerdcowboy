import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import {
  applyThemeChoice,
  followSystemTheme,
  readThemeChoice,
  resolveTheme,
  setThemeChoice,
  toThemeChoice,
} from './theme'

const withGlobal = (name: string, value: unknown, check: () => void): void => {
  vi.stubGlobal(name, value)
  try {
    check()
  } finally {
    vi.unstubAllGlobals()
  }
}

type MatchMediaStub = (query: string) => { matches: boolean }

const darkSystem =
  (dark: boolean): MatchMediaStub =>
  (query) => ({
    matches: dark && query === '(prefers-color-scheme: dark)',
  })

describe('toThemeChoice', () => {
  it('keeps explicit light and dark', () => {
    expect(toThemeChoice('light')).toBe('light')
    expect(toThemeChoice('dark')).toBe('dark')
  })

  it('treats anything else as system', () => {
    expect(toThemeChoice('system')).toBe('system')
    expect(toThemeChoice('null')).toBe('system')
    expect(toThemeChoice('')).toBe('system')
    expect(toThemeChoice('Dark')).toBe('system')
  })
})

describe('readThemeChoice', () => {
  it('reads the stored choice', () => {
    withGlobal('localStorage', { getItem: () => 'dark' }, () => {
      expect(readThemeChoice()).toBe('dark')
    })
  })

  it('falls back to system when nothing is stored', () => {
    withGlobal('localStorage', { getItem: () => null }, () => {
      expect(readThemeChoice()).toBe('system')
    })
  })

  it('falls back to system when storage throws', () => {
    const blocked = {
      getItem: (): never => {
        throw new Error('SecurityError')
      },
    }
    withGlobal('localStorage', blocked, () => {
      expect(readThemeChoice()).toBe('system')
    })
  })
})

describe('resolveTheme', () => {
  it('returns explicit choices without asking the system', () => {
    withGlobal('matchMedia', darkSystem(true), () => {
      expect(resolveTheme('light')).toBe('light')
    })
    withGlobal('matchMedia', darkSystem(false), () => {
      expect(resolveTheme('dark')).toBe('dark')
    })
  })

  it('follows the system preference for system', () => {
    withGlobal('matchMedia', darkSystem(true), () => {
      expect(resolveTheme('system')).toBe('dark')
    })
    withGlobal('matchMedia', darkSystem(false), () => {
      expect(resolveTheme('system')).toBe('light')
    })
  })
})

const BACKGROUNDS: Record<string, string> = {
  dark: ' #171311\n',
  light: '#f4ead8',
}

const blocked = (): never => {
  throw new Error('QuotaExceededError')
}

// A page with a <html data-theme> root, an optional theme-color meta, a
// stylesheet whose --bg follows data-theme, and Map-backed storage.
const fakePage = ({
  dark = false,
  meta = true,
}: { dark?: boolean; meta?: boolean } = {}): {
  media: EventTarget & { matches: boolean }
  metaTag: { content: string }
  root: { dataset: Record<string, string> }
  stored: Map<string, string>
} => {
  const root: { dataset: Record<string, string> } = { dataset: {} }
  const metaTag = { content: '' }
  const metaTags = new Map<string, { content: string }>()
  if (meta) {
    metaTags.set('meta[name="theme-color"]', metaTag)
  }
  vi.stubGlobal('document', {
    documentElement: root,
    querySelector: (selector: string) => metaTags.get(selector) ?? null,
  })
  vi.stubGlobal('getComputedStyle', (element: typeof root) => ({
    getPropertyValue: (name: string): string =>
      new Map([['--bg', BACKGROUNDS[element.dataset.theme]]]).get(name) ?? '',
  }))
  const media = Object.assign(new EventTarget(), { matches: dark })
  vi.stubGlobal('matchMedia', () => media)
  const stored = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    removeItem: (key: string) => stored.delete(key),
    setItem: (key: string, value: string) => stored.set(key, value),
  })
  onTestFinished(() => {
    vi.unstubAllGlobals()
  })
  return { media, metaTag, root, stored }
}

describe('applyThemeChoice', () => {
  it('sets data-theme and the trimmed --bg as theme-color', () => {
    const { metaTag, root } = fakePage({ dark: true })
    applyThemeChoice('system')
    expect(root.dataset.theme).toBe('dark')
    expect(metaTag.content).toBe('#171311')
    applyThemeChoice('light')
    expect(root.dataset.theme).toBe('light')
    expect(metaTag.content).toBe('#f4ead8')
  })

  it('skips theme-color when the page has no meta tag', () => {
    const { metaTag, root } = fakePage({ meta: false })
    applyThemeChoice('dark')
    expect(root.dataset.theme).toBe('dark')
    expect(metaTag.content).toBe('')
  })
})

describe('setThemeChoice', () => {
  it('stores explicit choices and forgets system', () => {
    const { root, stored } = fakePage()
    setThemeChoice('dark')
    expect(stored.get('theme')).toBe('dark')
    expect(root.dataset.theme).toBe('dark')
    setThemeChoice('system')
    expect(stored.has('theme')).toBe(false)
    expect(root.dataset.theme).toBe('light')
  })

  it('still applies the choice when storage throws', () => {
    const { root } = fakePage()
    vi.stubGlobal('localStorage', { removeItem: blocked, setItem: blocked })
    setThemeChoice('dark')
    expect(root.dataset.theme).toBe('dark')
    setThemeChoice('system')
    expect(root.dataset.theme).toBe('light')
  })
})

describe('followSystemTheme', () => {
  it('re-applies on a system change while following the system', () => {
    const { media, metaTag, root } = fakePage()
    followSystemTheme()
    media.matches = true
    media.dispatchEvent(new Event('change'))
    expect(root.dataset.theme).toBe('dark')
    expect(metaTag.content).toBe('#171311')
  })

  it('keeps an explicit choice when the system changes', () => {
    const { media, root, stored } = fakePage()
    stored.set('theme', 'light')
    root.dataset.theme = 'light'
    followSystemTheme()
    media.matches = true
    media.dispatchEvent(new Event('change'))
    expect(root.dataset.theme).toBe('light')
  })
})
