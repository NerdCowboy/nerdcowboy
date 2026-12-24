// @vitest-environment happy-dom
import type { Mock } from 'vite-plus/test'
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { onRelayout } from './dom'
import { initDividers } from './rope'

vi.mock(import('./dom'), () => ({
  onRelayout: vi.fn<(layout: () => void) => void>(),
}))

interface Entry {
  isIntersecting: boolean
}

interface FakeObserver {
  disconnect: Mock<() => void>
  fire: (entries: Array<Entry>) => void
  observe: Mock<(target: Element) => void>
  options: IntersectionObserverInit
}

type ObserverClass = new (
  fire: (entries: Array<Entry>) => void,
  options?: IntersectionObserverInit
) => FakeObserver

const fakeObserverClass = (instances: Array<FakeObserver>): ObserverClass =>
  class {
    public disconnect = vi.fn<() => void>()

    public fire: (entries: Array<Entry>) => void

    public observe = vi.fn<(target: Element) => void>()

    public options: IntersectionObserverInit

    public constructor(
      fire: (entries: Array<Entry>) => void,
      options: IntersectionObserverInit = {}
    ) {
      this.fire = fire
      this.options = options
      instances.push(this)
    }
  }

interface Browser {
  intersections: Array<FakeObserver>
  pendingFrames: () => number
  reducedMotion: { matches: boolean }
  resizes: Array<FakeObserver>
  runFrames: (ms: number) => void
}

const stubBrowser = (): Browser => {
  const intersections: Array<FakeObserver> = []
  const resizes: Array<FakeObserver> = []
  const reducedMotion = { matches: false }
  const pending = new Map<number, FrameRequestCallback>()
  let nextFrame = 0
  let clock = 0
  vi.stubGlobal('IntersectionObserver', fakeObserverClass(intersections))
  vi.stubGlobal('ResizeObserver', fakeObserverClass(resizes))
  vi.stubGlobal('matchMedia', () => reducedMotion)
  vi.stubGlobal('requestAnimationFrame', (onFrame: FrameRequestCallback) => {
    nextFrame += 1
    pending.set(nextFrame, onFrame)
    return nextFrame
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    pending.delete(id)
  })
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  vi.spyOn(SVGPathElement.prototype, 'getTotalLength').mockReturnValue(30)
  vi.spyOn(SVGPathElement.prototype, 'getPointAtLength').mockImplementation(
    (s) => new DOMPoint(s, 34)
  )
  onTestFinished(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    document.body.replaceChildren()
  })
  return {
    intersections,
    pendingFrames: () => pending.size,
    reducedMotion,
    resizes,
    runFrames: (ms: number): void => {
      clock += ms
      const due = [...pending.values()]
      pending.clear()
      for (const onFrame of due) {
        onFrame(clock)
      }
    },
  }
}

const lastOf = (observers: Array<FakeObserver>): FakeObserver => {
  const [last] = observers.slice(-1)
  return last
}

const addDivider = (size: { width: number }): SVGSVGElement => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.classList.add('lr-divider')
  svg.getBoundingClientRect = (): DOMRect => new DOMRect(0, 0, size.width, 56)
  document.body.append(svg)
  return svg
}

const relayout = (): void => {
  const [[layout]] = vi.mocked(onRelayout).mock.calls.slice(-1)
  layout()
}

const setup = (width: number): SVGSVGElement => {
  const svg = addDivider({ width })
  initDividers()
  relayout()
  return svg
}

const pathD = (svg: SVGSVGElement, selector: string): string => {
  const [path] = svg.querySelectorAll(selector)
  return String(path.getAttribute('d'))
}

const basePathD = (svg: SVGSVGElement): string => pathD(svg, '.rope-base')

describe('initDividers', () => {
  it('sizes each divider and hides it until it scrolls into view', () => {
    const { intersections } = stubBrowser()
    const svg = setup(300)
    expect(svg.getAttribute('viewBox')).toBe('0 0 300 56')
    expect(svg.style.opacity).toBe('0')
    expect(svg.querySelectorAll('.rope-group')).toHaveLength(1)
    expect(lastOf(intersections).observe).toHaveBeenCalledWith(svg)
    expect(lastOf(intersections).options).toStrictEqual({
      rootMargin: '0px 0px -8% 0px',
      threshold: 0.2,
    })
  })

  it('whips the rope in once it scrolls into view', () => {
    const { intersections, runFrames } = stubBrowser()
    const svg = setup(300)
    const observer = lastOf(intersections)
    observer.fire([{ isIntersecting: false }])
    expect(svg.style.opacity).toBe('0')
    observer.fire([{ isIntersecting: false }, { isIntersecting: true }])
    expect(svg.style.opacity).toBe('1')
    expect(observer.disconnect).toHaveBeenCalledOnce()
    runFrames(400)
    const midway = basePathD(svg)
    runFrames(300)
    expect(basePathD(svg)).not.toBe(midway)
  })

  it('ends on the full divider path with strands', () => {
    const { intersections, pendingFrames, runFrames } = stubBrowser()
    const svg = setup(300)
    lastOf(intersections).fire([{ isIntersecting: true }])
    runFrames(16)
    runFrames(1000)
    expect(pendingFrames()).toBe(0)
    expect(svg.children).toHaveLength(1)
    expect(basePathD(svg)).toMatch(/^M0 34L/u)
    expect(pathD(svg, '.rope-strands')).toMatch(/^M/u)
  })

  it('never replays the whip', () => {
    const { intersections, pendingFrames, runFrames } = stubBrowser()
    setup(300)
    const observer = lastOf(intersections)
    observer.fire([{ isIntersecting: true }])
    runFrames(1000)
    observer.fire([{ isIntersecting: true }])
    expect(pendingFrames()).toBe(0)
  })

  it('draws the static rope straight away for reduced motion', () => {
    const { intersections, pendingFrames, reducedMotion } = stubBrowser()
    reducedMotion.matches = true
    const svg = setup(300)
    expect(svg.style.opacity).toBe('1')
    expect(basePathD(svg)).toMatch(/^M0 34L/u)
    expect(pendingFrames()).toBe(0)
    expect(intersections).toHaveLength(0)
  })

  it('only relays out when the width changes', () => {
    const { intersections } = stubBrowser()
    const size = { width: 300 }
    const svg = addDivider(size)
    initDividers()
    relayout()
    relayout()
    expect(intersections).toHaveLength(1)
    size.width = 420
    relayout()
    expect(intersections[0].disconnect).toHaveBeenCalledOnce()
    expect(intersections).toHaveLength(2)
    expect(svg.getAttribute('viewBox')).toBe('0 0 420 56')
  })

  it('redraws a played divider statically on resize', () => {
    const { intersections, pendingFrames } = stubBrowser()
    const size = { width: 300 }
    const svg = addDivider(size)
    initDividers()
    relayout()
    lastOf(intersections).fire([{ isIntersecting: true }])
    size.width = 360
    relayout()
    expect(pendingFrames()).toBe(0)
    expect(svg.getAttribute('viewBox')).toBe('0 0 360 56')
    expect(basePathD(svg)).toMatch(/^M0 34L/u)
  })

  it('waits for a hidden divider to get a width', () => {
    const { resizes } = stubBrowser()
    const size = { width: 0 }
    const svg = addDivider(size)
    initDividers()
    relayout()
    const [sizer] = resizes
    expect(sizer.observe).toHaveBeenCalledWith(svg)
    sizer.fire([])
    expect(svg.hasAttribute('viewBox')).toBe(false)
    size.width = 240
    sizer.fire([])
    expect(sizer.disconnect).toHaveBeenCalledOnce()
    expect(svg.getAttribute('viewBox')).toBe('0 0 240 56')
  })
})
