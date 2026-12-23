// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { puffDust } from './dust'

const setup = (): HTMLElement => {
  vi.useFakeTimers({ toFake: ['setTimeout'] })
  vi.spyOn(Math, 'random').mockReturnValue(0)
  const container = document.createElement('div')
  document.body.append(container)
  onTestFinished(() => {
    container.remove()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })
  return container
}

const dots = (container: HTMLElement): Array<HTMLElement> => [
  ...container.querySelectorAll<HTMLElement>('.lr-dust'),
]

describe('puffDust', () => {
  it('scales the number of motes with strength', () => {
    const container = setup()
    puffDust(container, 10, 0)
    expect(dots(container)).toHaveLength(2)
    puffDust(container, 10, 1)
    expect(dots(container)).toHaveLength(7)
  })

  it('places motes at x and alternates their drift direction', () => {
    const container = setup()
    puffDust(container, 42, 0)
    const [first, second] = dots(container)
    expect(first.style.left).toBe('42px')
    expect(first.style.getPropertyValue('--dx')).toBe('-14px')
    expect(second.style.getPropertyValue('--dx')).toBe('14px')
    expect(first.style.getPropertyValue('--dy')).toBe('-6px')
    expect(first.style.getPropertyValue('--s')).toBe('0.6')
  })

  it('removes a mote when its animation ends', () => {
    const container = setup()
    puffDust(container, 0, 0)
    const [first] = dots(container)
    first.dispatchEvent(new Event('animationend'))
    expect(dots(container)).toHaveLength(1)
  })

  it('removes motes after a fallback delay when animations never end', () => {
    const container = setup()
    puffDust(container, 0, 0)
    vi.advanceTimersByTime(1499)
    expect(dots(container)).toHaveLength(2)
    vi.advanceTimersByTime(1)
    expect(dots(container)).toHaveLength(0)
  })
})
