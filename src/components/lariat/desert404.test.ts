// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { initDesert404 } from './desert404'
import { prefersReducedMotion } from './math'
import { rollWeedOn } from './rollWeed'
import { initVultures } from './vultures'

vi.mock(import('./rollWeed'), () => ({
  rollWeedOn: vi.fn<typeof rollWeedOn>(() => vi.fn<() => void>()),
}))
vi.mock(import('./vultures'), () => ({
  initVultures: vi.fn<typeof initVultures>(),
}))
vi.mock(import('./math'), async (importOriginal) => ({
  ...(await importOriginal()),
  prefersReducedMotion: vi.fn<() => boolean>(() => false),
}))

type Watcher = (entries: Array<{ isIntersecting: boolean }>) => void

interface Desert {
  doc: EventTarget
  intersect: (isIntersecting: boolean) => void
  resize: () => void
  size: { weed: number }
  stage: HTMLElement
}

const PARTS = ['weed', 'squash', 'spin', 'shadow']

const part = (name: string): HTMLElement =>
  document.querySelector<HTMLElement>(`[data-${name}]`) ??
  expect.unreachable(`missing ${name}`)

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

const notify = (
  kind: Kind,
  entries: Array<{ isIntersecting: boolean }>
): void => {
  for (const watch of watchers.get(kind) ?? []) {
    watch(entries)
  }
}

const stubObservers = (): Pick<Desert, 'intersect' | 'resize'> => {
  watchers.clear()
  vi.stubGlobal('IntersectionObserver', FakeObserver.bind(null, 'intersection'))
  vi.stubGlobal('ResizeObserver', FakeObserver.bind(null, 'resize'))
  return {
    intersect: (isIntersecting: boolean): void => {
      notify('intersection', [{ isIntersecting: false }, { isIntersecting }])
    },
    resize: (): void => {
      notify('resize', [])
    },
  }
}

const build = (names: Array<string>): HTMLElement => {
  const stage = document.createElement('div')
  stage.dataset.stage = ''
  Object.defineProperty(stage, 'clientWidth', { value: 1000 })
  for (const name of names) {
    const el = document.createElement('div')
    el.dataset[name] = ''
    stage.append(el)
  }
  document.body.append(stage)
  return stage
}

const setup = (names = PARTS): Desert => {
  onTestFinished(() => {
    document.body.replaceChildren()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.clearAllMocks()
  })
  vi.useFakeTimers({ toFake: ['setTimeout'] })
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
  const doc = new EventTarget()
  vi.spyOn(document, 'addEventListener').mockImplementation(
    doc.addEventListener.bind(doc)
  )
  const observers = stubObservers()
  const stage = build(names)
  const size = { weed: 80 }
  const weed = document.querySelector('[data-weed]')
  if (weed) {
    Object.defineProperty(weed, 'offsetWidth', { get: () => size.weed })
  }
  initDesert404()
  return { doc, ...observers, size, stage }
}

const rolls = (): number => vi.mocked(rollWeedOn).mock.calls.length

const rollOptions = (): Parameters<typeof rollWeedOn>[2] => {
  const [[...call]] = vi.mocked(rollWeedOn).mock.calls
  return call[2]
}

const must = <T>(value: T): NonNullable<T> =>
  value ?? expect.unreachable('missing roll option')

describe('initDesert404 setup', () => {
  it('does nothing without a stage', () => {
    initDesert404()
    expect(initVultures).not.toHaveBeenCalled()
  })

  it('starts the vultures even without a weed', () => {
    const { stage } = setup([])
    vi.advanceTimersByTime(1000)
    expect(initVultures).toHaveBeenCalledExactlyOnceWith(stage, false)
    expect(rolls()).toBe(0)
  })

  it('parks the weed mid-stage for reduced motion', () => {
    vi.mocked(prefersReducedMotion).mockReturnValueOnce(true)
    const { stage } = setup()
    const weed = part('weed')
    expect(initVultures).toHaveBeenCalledExactlyOnceWith(stage, true)
    expect(weed.style.transform).toBe('translate(580.0px, 0.0px)')
    expect(weed.style.opacity).toBe('1')
    expect(part('spin').style.transform).toBe('rotate(0.400rad)')
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('initDesert404 rolling', () => {
  it('waits for the stage to come into view', () => {
    const { intersect } = setup()
    intersect(true)
    expect(rolls()).toBe(0)
    vi.advanceTimersByTime(350)
    expect(rolls()).toBe(1)
    expect(rollOptions().size).toBe(80)
  })

  it('rolls once the stage scrolls into view', () => {
    const { intersect, stage } = setup()
    const weed = part('weed')
    vi.advanceTimersByTime(350)
    intersect(false)
    expect(rolls()).toBe(0)
    intersect(true)
    expect(rollWeedOn).toHaveBeenCalledWith(stage, weed, expect.any(Object))
  })

  it('shows the weed on start and draws its parts each frame', () => {
    const { intersect } = setup()
    const weed = part('weed')
    vi.advanceTimersByTime(350)
    intersect(true)
    const { onStart, render } = rollOptions()
    must(onStart)()
    expect(weed.style.opacity).toBe('1')
    must(render)({ angle: 1, sx: 1.1, sy: 0.9, x: 100, y: 64 })
    expect(weed.style.transform).toBe('translate(100.0px, -64.0px)')
    expect(part('squash').style.transform).toBe('scale(1.100, 0.900)')
    expect(part('shadow').style.transform).toBe(
      'translateX(108.0px) scale(0.725)'
    )
    expect(part('shadow').style.opacity).toBe('0.310')
  })

  it('hides the weed between rolls and rolls again after a pause', () => {
    const { intersect } = setup()
    const weed = part('weed')
    vi.advanceTimersByTime(350)
    intersect(true)
    intersect(true)
    expect(rolls()).toBe(1)
    must(rollOptions().onEnd)()
    expect(weed.style.opacity).toBe('0')
    vi.advanceTimersByTime(1799)
    expect(rolls()).toBe(1)
    vi.advanceTimersByTime(1)
    expect(rolls()).toBe(2)
  })

  it('waits for a width before rolling', () => {
    const { intersect, resize, size } = setup()
    size.weed = 0
    vi.advanceTimersByTime(350)
    intersect(true)
    expect(rolls()).toBe(0)
    size.weed = 60
    resize()
    expect(rollOptions().size).toBe(60)
  })

  it('stays idle in a background tab until it is shown again', () => {
    const { doc, intersect } = setup()
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    vi.advanceTimersByTime(350)
    intersect(true)
    expect(rolls()).toBe(0)
    hidden.mockReturnValue(false)
    doc.dispatchEvent(new Event('visibilitychange'))
    expect(rolls()).toBe(1)
  })
})
