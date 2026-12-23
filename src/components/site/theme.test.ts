import { describe, expect, it, vi } from 'vite-plus/test'

import { readThemeChoice, resolveTheme, toThemeChoice } from './theme'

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
