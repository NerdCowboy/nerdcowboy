// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { buildLassoSvg, measureLasso } from './lassoGeometry'
import type { LassoScene } from './lassoMotion'
import { createLassoDrag, joltTransform, renderThrow } from './lassoMotion'

const sceneFor = (narrow: boolean): LassoScene => {
  const geo = measureLasso({
    logosRect: { top: 560 },
    narrow,
    portraitHeight: 330,
    portraitRect: { height: 345, left: 520, top: 90, width: 345 },
    portraitWidth: 330,
    zoneRect: { height: 640, left: 40, top: 20, width: 1100 },
  })
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  return {
    geo,
    narrow,
    nodes: buildLassoSvg(svg, geo),
    portrait: document.createElement('div'),
    setScrunch: vi.fn<(amount: number) => void>(),
  }
}

const knotAt = (scene: LassoScene): { x: number; y: number } => {
  const transform = String(scene.nodes.knotGroup.getAttribute('transform'))
  const [translate] = transform.slice('translate('.length).split(')')
  const [x, y] = translate.split(' ').map(Number)
  return { x, y }
}

const portraitX = (scene: LassoScene): number => {
  const [x] = scene.portrait.style.transform
    .slice('translate('.length)
    .split('px')
  return Number(x)
}

const lastScrunch = (scene: LassoScene): number => {
  const [last] = vi.mocked(scene.setScrunch).mock.calls.slice(-1)
  return last[0]
}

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

describe('renderThrow', () => {
  it('starts the loop off to the left, ungripped', () => {
    const wide = sceneFor(false)
    const narrow = sceneFor(true)
    renderThrow(wide, 0)
    renderThrow(narrow, 0)
    const wideLead = wide.geo.restH.x - knotAt(wide).x
    const narrowLead = narrow.geo.restH.x - knotAt(narrow).x
    expect(narrowLead).toBeGreaterThan(100)
    expect(wideLead).toBeGreaterThan(narrowLead + 400)
    expect(lastScrunch(wide)).toBe(0)
  })

  it('springs the grip while the loop cinches', () => {
    const scene = sceneFor(false)
    renderThrow(scene, 0.58)
    expect(lastScrunch(scene)).toBe(0)
    renderThrow(scene, 0.7)
    expect(lastScrunch(scene)).toBeGreaterThan(0)
    expect(lastScrunch(scene)).toBeLessThan(1.2)
  })

  it('lands the honda at rest with a full grip', () => {
    const scene = sceneFor(false)
    renderThrow(scene, 1)
    const knot = knotAt(scene)
    expect(knot.x).toBeCloseTo(scene.geo.restH.x, 0)
    expect(knot.y).toBeCloseTo(scene.geo.restH.y, 0)
    expect(lastScrunch(scene)).toBe(1)
  })
})

interface Frames {
  run: (ms: number) => boolean
}

const fakeFrames = (): Frames => {
  const pending = new Map<number, FrameRequestCallback>()
  let nextId = 0
  let clock = 0
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  vi.stubGlobal(
    'requestAnimationFrame',
    (onFrame: FrameRequestCallback): number => {
      nextId += 1
      pending.set(nextId, onFrame)
      return nextId
    }
  )
  vi.stubGlobal('cancelAnimationFrame', (id: number): void => {
    pending.delete(id)
  })
  onTestFinished(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
  return {
    run: (ms: number): boolean => {
      clock += ms
      const due = [...pending.values()]
      pending.clear()
      for (const onFrame of due) {
        onFrame(clock)
      }
      return pending.size > 0
    },
  }
}

// Portrait x offsets, frame by frame, until the drag comes to rest.
const springBack = (frames: Frames, scene: LassoScene): Array<number> => {
  const xs: Array<number> = []
  while (frames.run(16) && xs.length < 1000) {
    xs.push(portraitX(scene))
  }
  return xs
}

const settle = (frames: Frames): number => {
  let count = 1
  while (frames.run(16) && count < 1000) {
    count += 1
  }
  return count
}

describe('createLassoDrag', () => {
  it('refuses to start until the throw has settled', () => {
    const frames = fakeFrames()
    const drag = createLassoDrag(sceneFor(false), { raf: 0 })
    expect(drag.controller.start()).toBe(false)
    expect(frames.run(16)).toBe(false)
    drag.markSettled()
    expect(drag.controller.start()).toBe(true)
    expect(frames.run(16)).toBe(true)
  })

  it('tugs the portrait, tuck mask, and scrunch with the pointer', () => {
    const frames = fakeFrames()
    const scene = sceneFor(false)
    const drag = createLassoDrag(scene, { raf: 0 })
    drag.markSettled()
    drag.controller.start()
    drag.controller.move(30, 40)
    frames.run(16)
    expect(scene.portrait.style.transform).toBe(
      'translate(30.0px, 40.0px) rotate(-3deg)'
    )
    expect(scene.nodes.tuckPoly.getAttribute('transform')).toBe(
      'translate(30.0 40.0)'
    )
    expect(lastScrunch(scene)).toBe(1.25)
  })

  it('ignores moves when no drag is in progress', () => {
    const frames = fakeFrames()
    const scene = sceneFor(false)
    const drag = createLassoDrag(scene, { raf: 0 })
    drag.markSettled()
    drag.controller.move(50, 50)
    drag.controller.start()
    frames.run(16)
    expect(scene.portrait.style.transform).toBe(
      'translate(0.0px, 0.0px) rotate(-3deg)'
    )
  })

  it('springs back past center after release, then rests', () => {
    const frames = fakeFrames()
    const scene = sceneFor(false)
    const drag = createLassoDrag(scene, { raf: 0 })
    drag.markSettled()
    drag.controller.start()
    drag.controller.move(80, 0)
    frames.run(16)
    drag.controller.release()
    const xs = springBack(frames, scene)
    expect(Math.min(...xs)).toBeLessThan(0)
    expect(scene.portrait.style.transform).toBe('')
    expect(scene.nodes.tuckPoly.hasAttribute('transform')).toBe(false)
    expect(lastScrunch(scene)).toBe(1)
  })

  it('can be grabbed again mid-spring, while held, and after resting', () => {
    const frames = fakeFrames()
    const loop = { raf: 0 }
    const drag = createLassoDrag(sceneFor(false), loop)
    drag.markSettled()
    drag.controller.start()
    drag.controller.move(80, 0)
    frames.run(16)
    expect(drag.controller.start()).toBe(true)
    drag.controller.release()
    frames.run(16)
    expect(drag.controller.start()).toBe(true)
    drag.controller.release()
    expect(settle(frames)).toBeGreaterThan(10)
    expect(drag.controller.start()).toBe(true)
  })
})
