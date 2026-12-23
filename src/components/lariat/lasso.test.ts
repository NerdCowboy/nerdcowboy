// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { onRelayout } from './dom'
import { initLasso } from './lasso'
import { createScrunch } from './scrunch'

vi.mock(import('./dom'), () => ({
  onRelayout: vi.fn<(layout: () => void) => void>(),
}))
vi.mock(import('./scrunch'), () => ({
  createScrunch: vi.fn<typeof createScrunch>(() => ({
    set: vi.fn<(amount: number) => string>((amount) => `M${amount}`),
    setup: vi.fn<() => void>(),
  })),
}))

const NARROW_QUERY = '(width <= 53.75em)'

interface Page {
  frames: { pending: () => number; run: (ms: number) => void }
  media: { narrow: boolean; reduced: boolean }
  portrait: HTMLElement
  svg: SVGSVGElement
  wrap: HTMLElement
  zone: { el: HTMLElement; width: number }
}

const stubFrames = (): Page['frames'] => {
  const pending = new Map<number, FrameRequestCallback>()
  let nextFrame = 0
  let clock = 0
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  vi.stubGlobal('requestAnimationFrame', (onFrame: FrameRequestCallback) => {
    nextFrame += 1
    pending.set(nextFrame, onFrame)
    return nextFrame
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    pending.delete(id)
  })
  return {
    pending: () => pending.size,
    run: (ms: number): void => {
      clock += ms
      const due = [...pending.values()]
      pending.clear()
      for (const onFrame of due) {
        onFrame(clock)
      }
    },
  }
}

const placed = <T extends Element>(node: T, rect: () => DOMRect): T => {
  node.getBoundingClientRect = rect
  return node
}

const div = (className: string): HTMLElement => {
  const node = document.createElement('div')
  node.className = className
  return node
}

const stubMedia = (): Page['media'] => {
  const media = { narrow: false, reduced: false }
  vi.stubGlobal('matchMedia', (query: string) => {
    if (query === NARROW_QUERY) {
      return { matches: media.narrow }
    }
    return { matches: media.reduced }
  })
  onTestFinished(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.mocked(createScrunch).mockClear()
    document.body.replaceChildren()
  })
  return media
}

const buildPage = (withPhoto = true): Page => {
  const zone = { el: div('lr-lasso-zone'), width: 1100 }
  placed(zone.el, () => new DOMRect(0, 0, zone.width, 640))
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.classList.add('lr-lasso')
  const wrap = placed(div('lr-portrait-wrap'), () => new DOMRect(0, 80, 1, 1))
  vi.spyOn(wrap, 'setPointerCapture').mockReturnValue()
  const portrait = placed(
    div('lr-portrait'),
    () => new DOMRect(520, 90, 345, 345)
  )
  Object.defineProperties(portrait, {
    offsetHeight: { value: 330 },
    offsetWidth: { value: 330 },
  })
  if (withPhoto) {
    portrait.append(div('lr-photo'))
  }
  wrap.append(portrait)
  const logos = placed(div('lr-logos'), () => new DOMRect(0, 560, 1, 1))
  zone.el.append(svg, wrap, logos)
  document.body.append(zone.el)
  return { frames: stubFrames(), media: stubMedia(), portrait, svg, wrap, zone }
}

const relayout = (): void => {
  const [[layout]] = vi.mocked(onRelayout).mock.calls.slice(-1)
  layout()
}

const lastScrunch = (): ReturnType<typeof createScrunch> => {
  const [last] = vi.mocked(createScrunch).mock.results.slice(-1)
  if (last.type !== 'return') {
    throw new TypeError('createScrunch was not called')
  }
  return last.value
}

const grab = (wrap: HTMLElement): boolean => {
  wrap.dispatchEvent(new PointerEvent('pointerdown', { button: 0 }))
  const grabbed = wrap.classList.contains('is-dragging')
  wrap.dispatchEvent(new PointerEvent('pointerup'))
  return grabbed
}

describe('initLasso', () => {
  it('waits out the intro delay, then throws the lasso', () => {
    const { frames, portrait, svg } = buildPage()
    initLasso()
    relayout()
    expect(svg.getAttribute('viewBox')).toBe('0 0 1100 640')
    frames.run(500)
    expect(svg.style.opacity).toBe('0')
    frames.run(200)
    expect(svg.style.opacity).toBe('1')
    frames.run(800)
    expect(portrait.style.transform).toMatch(/^translate\(/u)
  })

  it('settles after the throw and lets the portrait be dragged', () => {
    const { frames, portrait, wrap } = buildPage()
    initLasso()
    relayout()
    expect(grab(wrap)).toBe(false)
    frames.run(600)
    frames.run(1150)
    expect(frames.pending()).toBe(0)
    expect(portrait.style.transform).toBe('')
    expect(grab(wrap)).toBe(true)
  })

  it('scrunches the photo where the rope pinches it', () => {
    const { portrait } = buildPage()
    initLasso()
    relayout()
    const scrunch = lastScrunch()
    expect(createScrunch).toHaveBeenCalledWith(portrait.firstElementChild)
    expect(scrunch.setup).toHaveBeenCalledWith(
      expect.objectContaining({ depth: 13, height: 330, width: 330 })
    )
    expect(portrait.style.clipPath).toBe("path('M0')")
  })

  it('only updates the clip path when the scrunch changes', () => {
    const { frames, portrait } = buildPage()
    const clipWrites: Array<string> = []
    Object.defineProperty(portrait, 'style', {
      value: {
        get clipPath(): string {
          return clipWrites.join('|')
        },
        set clipPath(clip: string) {
          clipWrites.push(clip)
        },
        transform: '',
      },
    })
    initLasso()
    relayout()
    frames.run(700)
    frames.run(16)
    expect(clipWrites).toStrictEqual(["path('M0')"])
    frames.run(2000)
    expect(clipWrites.slice(-1)).toStrictEqual(["path('M1')"])
  })

  it('draws the lasso at rest for reduced motion', () => {
    const { frames, media, wrap } = buildPage()
    media.reduced = true
    initLasso()
    relayout()
    expect(lastScrunch().set).toHaveBeenLastCalledWith(1)
    expect(frames.pending()).toBe(0)
    expect(grab(wrap)).toBe(false)
  })

  it('skips unchanged relayouts and redraws at rest after a resize', () => {
    const { frames, svg, wrap, zone } = buildPage()
    initLasso()
    relayout()
    relayout()
    expect(lastScrunch().setup).toHaveBeenCalledOnce()
    zone.width = 900
    relayout()
    expect(svg.getAttribute('viewBox')).toBe('0 0 900 640')
    expect(frames.pending()).toBe(0)
    expect(grab(wrap)).toBe(true)
  })

  it('trails the stacked-layout tail in from off-screen left', () => {
    const { media, svg } = buildPage()
    media.narrow = true
    media.reduced = true
    initLasso()
    relayout()
    const [base] = svg.querySelectorAll('.rope-base')
    expect(base.getAttribute('d')).toMatch(/^M-12\.0 /u)
  })

  it('leaves the photo unclipped when there is no photo', () => {
    const { portrait } = buildPage(false)
    initLasso()
    relayout()
    expect(createScrunch).not.toHaveBeenCalled()
    expect(portrait.style.clipPath).toBe('')
  })

  it('keys relayouts on the portrait itself when it has no parent', () => {
    const { svg } = buildPage()
    const root = placed(
      document.documentElement,
      () => new DOMRect(520, 90, 345, 345)
    )
    root.classList.add('lr-portrait')
    onTestFinished(() => {
      root.classList.remove('lr-portrait')
    })
    initLasso()
    relayout()
    expect(svg.getAttribute('viewBox')).toBe('0 0 1100 640')
    expect(lastScrunch().setup).toHaveBeenCalledOnce()
  })

  it('does nothing without the lasso markup', () => {
    const { svg, zone } = buildPage()
    zone.el.remove()
    initLasso()
    relayout()
    expect(svg.hasAttribute('viewBox')).toBe(false)
  })
})
