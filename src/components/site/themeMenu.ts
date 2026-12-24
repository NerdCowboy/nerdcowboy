import {
  THEME_LABELS,
  applyThemeChoice,
  followSystemTheme,
  readThemeChoice,
  setThemeChoice,
  toThemeChoice,
} from './theme'

interface MenuParts {
  items: Array<HTMLButtonElement>
  menu: HTMLElement
  root: HTMLElement
  toggle: HTMLButtonElement
}

const findParts = (): MenuParts | null => {
  const root = document.querySelector<HTMLElement>('[data-theme-menu]')
  if (!root) {
    return null
  }
  const toggle = root.querySelector<HTMLButtonElement>('[data-theme-toggle]')
  const menu = root.querySelector<HTMLElement>('[role="menu"]')
  if (!toggle || !menu) {
    return null
  }
  const items = [
    ...menu.querySelectorAll<HTMLButtonElement>('[data-theme-choice]'),
  ]
  return { items, menu, root, toggle }
}

export const wrapIndex = (index: number, length: number): number =>
  ((index % length) + length) % length

// `index` is -1 when focus isn't on an item. Null means the key isn't a move.
export const nextIndex = (
  key: string,
  index: number,
  length: number
): number | null => {
  if (key === 'ArrowDown') {
    return wrapIndex(index + 1, length)
  }
  if (key === 'ArrowUp') {
    if (index < 0) {
      return length - 1
    }
    return wrapIndex(index - 1, length)
  }
  if (key === 'Home') {
    return 0
  }
  if (key === 'End') {
    return length - 1
  }
  return null
}

const bindMenu = ({ items, menu, root, toggle }: MenuParts): void => {
  const sync = (): void => {
    const current = readThemeChoice()
    for (const item of items) {
      const checked = item.dataset.themeChoice === current
      item.setAttribute('aria-checked', String(checked))
    }
    toggle.setAttribute('aria-label', `Color theme: ${THEME_LABELS[current]}`)
  }

  const focusItem = (index: number): void => {
    items[wrapIndex(index, items.length)].focus()
  }

  const open = (index: number): void => {
    menu.hidden = false
    toggle.setAttribute('aria-expanded', 'true')
    focusItem(index)
  }

  const close = (refocus: boolean): void => {
    if (menu.hidden !== false) {
      return
    }
    menu.hidden = true
    toggle.setAttribute('aria-expanded', 'false')
    if (refocus) {
      toggle.focus()
    }
  }

  const checkedIndex = (): number =>
    Math.max(
      0,
      items.findIndex((item) => item.getAttribute('aria-checked') === 'true')
    )

  toggle.addEventListener('click', () => {
    if (menu.hidden === false) {
      close(true)
    } else {
      open(checkedIndex())
    }
  })

  toggle.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      open(checkedIndex())
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      open(items.length - 1)
    }
  })

  menu.addEventListener('keydown', (event) => {
    const index = items.indexOf(document.activeElement as HTMLButtonElement)
    const next = nextIndex(event.key, index, items.length)
    if (next !== null) {
      event.preventDefault()
      focusItem(next)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
    } else if (event.key === 'Tab') {
      close(false)
    }
  })

  for (const item of items) {
    item.addEventListener('click', () => {
      setThemeChoice(toThemeChoice(String(item.dataset.themeChoice)))
      sync()
      close(true)
    })
  }

  // A null relatedTarget is a pointer press (Safari never focuses buttons on
  // click); presses outside are handled by the pointerdown listener below.
  root.addEventListener('focusout', (event) => {
    const next = event.relatedTarget
    if (next !== null && !root.contains(next as Node)) {
      close(false)
    }
  })

  document.addEventListener('pointerdown', (event) => {
    if (!event.composedPath().includes(root)) {
      close(false)
    }
  })

  sync()
}

export const initThemeMenu = (): void => {
  applyThemeChoice(readThemeChoice())
  followSystemTheme()
  const parts = findParts()
  if (parts) {
    bindMenu(parts)
  }
}
