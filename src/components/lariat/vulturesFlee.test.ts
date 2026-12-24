// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { initVultures } from './vultures'

type FrameFn = (now: number) => void
type Watcher = (entries: Array<{ isIntersecting: boolean }>) => void

const watchers: Array<Watcher> = []

class FakeObserver {
  public readonly targets: Array<Element> = []

  public constructor(watch: Watcher) {
    watchers.push(watch)
  }

  public observe(target: Element): void {
    this.targets.push(target)
  }
}

interface Sky {
  bird: HTMLElement
  page: EventTarget
  rect: { height: number; left: number; width: number }
  run: (ms: number) => void
  stage: HTMLElement
}

const setup = (height: number): Sky => {
  onTestFinished(() => {
    document.body.replaceChildren()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
  watchers.length = 0
  vi.stubGlobal('IntersectionObserver', FakeObserver)
  vi.stubGlobal('ResizeObserver', FakeObserver)
  const frames: Array<FrameFn> = []
  vi.stubGlobal('requestAnimationFrame', (frame: FrameFn) => frames.push(frame))
  const page = new EventTarget()
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page))
  const clock = { now: 0 }
  const readClock = (): number => clock.now
  vi.spyOn(performance, 'now').mockImplementation(readClock)
  vi.spyOn(Math, 'random').mockReturnValue(0)
  const stage = document.createElement('div')
  const bird = document.createElement('div')
  bird.dataset.vulture = ''
  stage.append(bird)
  document.body.append(stage)
  const rect = { height, left: 0, width: 1000 }
  const measure = (): DOMRect => DOMRect.fromRect({ ...rect, x: rect.left })
  vi.spyOn(stage, 'getBoundingClientRect').mockImplementation(measure)
  initVultures(stage, false)
  for (const watch of watchers) {
    watch([{ isIntersecting: true }])
  }
  const run = (ms: number): void => {
    const end = clock.now + ms
    while (clock.now < end) {
      clock.now = Math.min(end, clock.now + 50)
      for (const frame of frames.splice(0)) {
        frame(clock.now)
      }
    }
  }
  for (const frame of frames.splice(0)) {
    frame(clock.now)
  }
  return { bird, page, rect, run, stage }
}

// The first orbit's position at the start of the clock.
const home = (height: number): { x: number; y: number } => ({
  x: (0.34 + 0.16 * Math.cos(0.4)) * 1000,
  y: (0.13 + 0.04 * Math.sin(0.4) + Math.sin(0.4) * 0.012) * height,
})

const point = (stage: HTMLElement, x: number, y: number): void => {
  stage.dispatchEvent(
    new PointerEvent('pointermove', { clientX: x, clientY: y })
  )
}

const flapping = (bird: HTMLElement): boolean =>
  bird.classList.contains('is-flapping')

// Reads the bird's position back out of its transform.
const posOf = (bird: HTMLElement): { x: number; y: number } => {
  const [x, y] = bird.style.transform.slice('translate('.length).split('px')
  return { x: Number(x), y: Number(y.slice(2)) }
}

const xOf = (bird: HTMLElement): number => posOf(bird).x

describe('initVultures, spooked', () => {
  it('ignores a pointer out of reach', () => {
    const { bird, stage } = setup(500)
    point(stage, 0, 400)
    expect(flapping(bird)).toBe(false)
  })

  it('flaps off when the pointer comes close', () => {
    const { bird, stage } = setup(500)
    const { x, y } = home(500)
    stage.dispatchEvent(
      new PointerEvent('pointerdown', { clientX: x + 20, clientY: y })
    )
    expect(flapping(bird)).toBe(true)
  })

  it('climbs away and vanishes over the top', () => {
    const { bird, run, stage } = setup(500)
    const { x, y } = home(500)
    point(stage, x, y)
    run(1000)
    expect(bird.style.opacity).not.toBe('0')
    run(1000)
    expect(bird.style.opacity).toBe('0')
    expect(flapping(bird)).toBe(false)
  })

  it.each([
    ['right', 0, 1000],
    ['left', 10, -1],
  ])('flees off the %s edge of a tall stage', (_side, offset, sign) => {
    const { bird, run, stage } = setup(10_000)
    const { x, y } = home(10_000)
    point(stage, x + offset, y)
    run(2000)
    expect(Math.sign(xOf(bird) - x)).toBe(Math.sign(sign))
    run(4000)
    expect(bird.style.opacity).toBe('0')
  })

  it('is not spooked again while fleeing', () => {
    const { bird, run, stage } = setup(500)
    const { x, y } = home(500)
    point(stage, x, y)
    const add = vi.spyOn(bird.classList, 'add')
    run(100)
    const now = posOf(bird)
    point(stage, now.x, now.y)
    expect(add).not.toHaveBeenCalled()
  })

  it('re-measures the stage after a scroll', () => {
    const { bird, page, rect, stage } = setup(500)
    const { x, y } = home(500)
    rect.left = 300
    point(stage, x + 300, y)
    expect(flapping(bird)).toBe(false)
    page.dispatchEvent(new Event('scroll'))
    point(stage, x + 300, y)
    expect(flapping(bird)).toBe(true)
  })
})

describe('initVultures, returning', () => {
  it('glides back in a while later and circles again', () => {
    const { bird, run, stage } = setup(500)
    const { x, y } = home(500)
    point(stage, x, y)
    run(2000)
    run(6000)
    expect(bird.style.opacity).toBe('0')
    run(1500)
    expect(Number(bird.style.opacity)).toBeGreaterThan(0)
    expect(xOf(bird)).toBeLessThan(x)
    const gliding = posOf(bird)
    point(stage, gliding.x, gliding.y)
    expect(flapping(bird)).toBe(false)
    run(4200)
    const circling = posOf(bird)
    point(stage, circling.x, circling.y)
    expect(flapping(bird)).toBe(true)
  })
})
