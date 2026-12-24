export type ThemeChoice = 'dark' | 'light' | 'system'

const STORAGE_KEY = 'theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

export const THEME_LABELS: Record<ThemeChoice, string> = {
  dark: 'Dark',
  light: 'Light',
  system: 'System',
}

export const toThemeChoice = (value: string): ThemeChoice => {
  if (value === 'dark' || value === 'light') {
    return value
  }
  return 'system'
}

// Storage throws when blocked (privacy modes, sandboxed iframes); the theme
// then just follows the system for this visit.
export const readThemeChoice = (): ThemeChoice => {
  try {
    return toThemeChoice(String(localStorage.getItem(STORAGE_KEY)))
  } catch {
    return 'system'
  }
}

const writeThemeChoice = (choice: ThemeChoice): void => {
  try {
    if (choice === 'system') {
      localStorage.removeItem(STORAGE_KEY)
    } else {
      localStorage.setItem(STORAGE_KEY, choice)
    }
  } catch {
    // Not persisted; the choice still applies to this page.
  }
}

export const resolveTheme = (choice: ThemeChoice): 'dark' | 'light' => {
  if (choice !== 'system') {
    return choice
  }
  if (globalThis.matchMedia(DARK_QUERY).matches) {
    return 'dark'
  }
  return 'light'
}

export const applyThemeChoice = (choice: ThemeChoice): void => {
  const root = document.documentElement
  root.dataset.theme = resolveTheme(choice)
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]'
  )
  if (meta) {
    meta.content = getComputedStyle(root).getPropertyValue('--bg').trim()
  }
}

export const setThemeChoice = (choice: ThemeChoice): void => {
  writeThemeChoice(choice)
  applyThemeChoice(choice)
}

export const followSystemTheme = (): void => {
  globalThis.matchMedia(DARK_QUERY).addEventListener('change', () => {
    if (readThemeChoice() === 'system') {
      applyThemeChoice('system')
    }
  })
}
