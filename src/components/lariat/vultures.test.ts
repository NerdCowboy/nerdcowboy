// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { initVultures } from './vultures'

type FrameFn = (now: number) => void
type Watcher = (entries: Array<{ isIntersecting: boolean }>) => void
type Kind = 'intersection' | 'resize'

const watchers = new Map<Kind, Array<Watcher>>()

class FakeObserver {
  public readonly targets: Array<Element> = []

  public constructor(kind: Kind, watch: Watcher) {
    watchers.set(kind, [...(watchers.get(kind) ?? []), watch])
  }

  public observe(target: Element): void {
    this.targets.push(target)
  }
}

const notify = (kind: Kind, isIntersecting: boolean): void => {
  for (const watch of watchers.get(kind) ?? []) {
    watch([{ isIntersecting }])
  }
}

interface Sky {
  birds: Array<HTMLElement>
  frames: Array<FrameFn>
  rect: { height: number; width: number }
  stage: HTMLElement
}

const START = 1000

const setup = (count: number, still: boolean): Sky => {
  onTestFinished(() => {
    document.body.replaceChildren()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
  watchers.clear()
  vi.stubGlobal('IntersectionObserver', FakeObserver.bind(null, 'intersection'))
  vi.stubGlobal('ResizeObserver', FakeObserver.bind(null, 'resize'))
  const frames: Array<FrameFn> = []
  vi.stubGlobal('requestAnimationFrame', (frame: FrameFn) => frames.push(frame))
  vi.spyOn(performance, 'now').mockReturnValue(START)
  const stage = document.createElement('div')
  const birds = Array.from({ length: count }, () => {
    const bird = document.createElement('div')
    bird.dataset.vulture = ''
    return bird
  })
  stage.append(...birds)
  document.body.append(stage)
  const rect = { height: 500, width: 1000 }
  const measure = (): DOMRect => DOMRect.fromRect(rect)
  vi.spyOn(stage, 'getBoundingClientRect').mockImplementation(measure)
  initVultures(stage, still)
  return { birds, frames, rect, stage }
}

const step = (frames: Array<FrameFn>, now: number): void => {
  for (const frame of frames.splice(0)) {
    frame(now)
  }
}

// Where the first orbit puts its bird at the start of the clock.
const firstOrbitAt = (width: number): string => {
  const x = (0.34 + 0.16 * Math.cos(0.4)) * width
  const y = (0.13 + 0.04 * Math.sin(0.4) + Math.sin(0.4) * 0.012) * 500
  return `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
}

describe('initVultures, reduced motion', () => {
  it('places the birds still on their orbits', () => {
    const { birds, frames } = setup(1, true)
    expect(birds[0].style.transform).toContain(firstOrbitAt(1000))
    expect(birds[0].style.opacity).not.toBe('')
    expect(frames).toHaveLength(0)
  })

  it('re-places them when the stage resizes', () => {
    const { birds, rect } = setup(1, true)
    rect.width = 600
    notify('resize', true)
    expect(birds[0].style.transform).toContain(firstOrbitAt(600))
  })

  it('never animates or scatters', () => {
    const { birds, frames, stage } = setup(1, true)
    notify('intersection', true)
    stage.dispatchEvent(new PointerEvent('pointermove'))
    expect(frames).toHaveLength(0)
    expect(birds[0].classList.contains('is-flapping')).toBe(false)
  })
})

describe('initVultures, circling', () => {
  it('waits until the stage is on screen', () => {
    const { birds, frames } = setup(1, false)
    expect(birds[0].style.transform).toBe('')
    expect(frames).toHaveLength(0)
    notify('intersection', true)
    step(frames, START)
    expect(birds[0].style.transform).toContain(firstOrbitAt(1000))
  })

  it('keeps one frame loop while visible and stops when hidden', () => {
    const { frames } = setup(1, false)
    notify('intersection', true)
    notify('intersection', true)
    expect(frames).toHaveLength(1)
    step(frames, START + 16)
    expect(frames).toHaveLength(1)
    notify('intersection', false)
    step(frames, START + 32)
    expect(frames).toHaveLength(0)
  })

  it('reuses orbits when there are more birds than thermals', () => {
    const { birds, frames } = setup(4, false)
    notify('intersection', true)
    step(frames, START + 500)
    expect(birds[3].style.transform).toBe(birds[0].style.transform)
    expect(birds[1].style.transform).not.toBe(birds[0].style.transform)
  })

  it('banks and swells as it comes around the near side', () => {
    const { birds, frames } = setup(1, false)
    notify('intersection', true)
    step(frames, START)
    const far = Number(birds[0].style.opacity)
    // A quarter turn of the 13s orbit brings it nearest the viewer.
    step(frames, START + 13_000 / 4)
    expect(Number(birds[0].style.opacity)).toBeGreaterThan(far)
  })
})
