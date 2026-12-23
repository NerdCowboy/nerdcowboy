import { describe, expect, it } from 'vite-plus/test'

import { nextIndex, wrapIndex } from './themeMenu'

describe('wrapIndex', () => {
  it('wraps past either end', () => {
    expect(wrapIndex(3, 3)).toBe(0)
    expect(wrapIndex(-1, 3)).toBe(2)
    expect(wrapIndex(1, 3)).toBe(1)
  })
})

describe('nextIndex', () => {
  it('moves and wraps with the arrow keys', () => {
    expect(nextIndex('ArrowDown', 0, 3)).toBe(1)
    expect(nextIndex('ArrowDown', 2, 3)).toBe(0)
    expect(nextIndex('ArrowUp', 1, 3)).toBe(0)
    expect(nextIndex('ArrowUp', 0, 3)).toBe(2)
  })

  it('enters from the matching end when focus is off the items', () => {
    expect(nextIndex('ArrowDown', -1, 3)).toBe(0)
    expect(nextIndex('ArrowUp', -1, 3)).toBe(2)
  })

  it('jumps with Home and End', () => {
    expect(nextIndex('Home', 2, 3)).toBe(0)
    expect(nextIndex('End', -1, 3)).toBe(2)
  })

  it('ignores keys that are not moves', () => {
    expect(nextIndex('Escape', 0, 3)).toBeNull()
    expect(nextIndex('a', 0, 3)).toBeNull()
  })
})
