import { describe, expect, it } from 'vite-plus/test'

import { joltTransform } from './lassoMotion'

describe('joltTransform', () => {
  it('leaves the portrait alone while the loop is still flying in', () => {
    expect(joltTransform(0)).toBe('')
    expect(joltTransform(0.5)).toBe('')
  })

  it('starts the jolt from rest at the start of the cinch', () => {
    expect(joltTransform(0.58)).toBe('translate(0.0px, 0.0px) rotate(-3.00deg)')
  })

  it('jolts the portrait mid-cinch', () => {
    expect(joltTransform(0.65)).not.toBe('')
    expect(joltTransform(0.65)).not.toBe(joltTransform(0.58))
  })

  it('hands back to the CSS rotation once the throw ends', () => {
    expect(joltTransform(1)).toBe('')
    expect(joltTransform(1.2)).toBe('')
  })
})
