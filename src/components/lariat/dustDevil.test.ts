// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { spawnDustDevil } from './dustDevil'
import { drawGrains } from './dustGrains'
import { prefersReducedMotion } from './math'
import { windDown, windUp } from './tumbleSound'

vi.mock(import('./dustGrains'), async (importOriginal) => ({
  ...(await importOriginal()),
  drawGrains: vi.fn<typeof drawGrains>(),
}))
vi.mock(import('./math'), async (importOriginal) => ({
  ...(await importOriginal()),
  pixelRatio: vi.fn<() => number>(() => 2),
  prefersReducedMotion: vi.fn<() => boolean>(() => false),
}))
vi.mock(import('./tumbleSound'), () => ({
  windDown: vi.fn<typeof windDown>(),
  windUp: vi.fn<typeof windUp>(),
}))

type FrameFn = (now: number) => void

const START = 1000

// Records what each frame paints.
const fakeCtx = (): {
  clearRect: ReturnType<typeof vi.fn<() => void>>
  createRadialGradient: () => { addColorStop: (at: number, c: string) => void }
  drawImage: ReturnType<typeof vi.fn<() => void>>
  fillRect: ReturnType<typeof vi.fn<(...box: Array<number>) => void>>
  setTransform: ReturnType<typeof vi.fn<(...m: Array<number>) => void>>
  stops: Array<string>
} => {
  const stops: Array<string> = []
  return {
    clearRect: vi.fn<() => void>(),
    createRadialGradient: () => ({
      addColorStop: (_at: number, color: string): void => {
        stops.push(color)
      },
    }),
    drawImage: vi.fn<() => void>(),
    fillRect: vi.fn<(...box: Array<number>) => void>(),
    setTransform: vi.fn<(...m: Array<number>) => void>(),
    stops,
  }
}

type Ctx = ReturnType<typeof fakeCtx>

const sizer = {
  disconnect: vi.fn<() => void>(),
  fit: (): void => {
    // Replaced by the observer under test.
  },
}

class FakeResizeObserver {
  public readonly targets: Array<Element> = []

  public readonly disconnect = sizer.disconnect

  public constructor(fit: () => void) {
    sizer.fit = fit
  }

  public observe(target: Element): void {
    this.targets.push(target)
  }
}

const stubCanvas = (contexts: Array<Ctx | null>): void => {
  const proto = HTMLCanvasElement.prototype
  const original = Object.getOwnPropertyDescriptor(proto, 'getContext')
  Object.defineProperty(proto, 'getContext', {
    configurable: true,
    value: () => contexts.shift() ?? null,
  })
  vi.spyOn(proto, 'clientWidth', 'get').mockReturnValue(400)
  vi.spyOn(proto, 'clientHeight', 'get').mockReturnValue(160)
  onTestFinished(() => {
    if (original) {
      Object.defineProperty(proto, 'getContext', original)
    }
  })
}

interface Devil {
  ctx: Ctx
  desert: HTMLElement
  frames: Array<FrameFn>
}

const setup = (contexts: Array<Ctx | null>): Omit<Devil, 'ctx'> => {
  onTestFinished(() => {
    document.body.replaceChildren()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.clearAllMocks()
  })
  stubCanvas(contexts)
  const frames: Array<FrameFn> = []
  vi.stubGlobal('requestAnimationFrame', (frame: FrameFn) => frames.push(frame))
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.spyOn(performance, 'now').mockReturnValue(START)
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
  const desert = document.createElement('div')
  document.body.append(desert)
  return { desert, frames }
}

const spawn = (onDone?: () => void): Devil => {
  const ctx = fakeCtx()
  const devil = setup([ctx, fakeCtx(), fakeCtx()])
  spawnDustDevil(devil.desert, onDone)
  return { ...devil, ctx }
}

const stepTo = (frames: Array<FrameFn>, elapsed: number): void => {
  for (const frame of frames.splice(0)) {
    frame(START + elapsed)
  }
}

// Steps frames 50ms apart through `to` ms, or until the devil collapses.
const runTo = (frames: Array<FrameFn>, from: number, to: number): void => {
  for (let t = from; t <= to && frames.length > 0; t += 50) {
    stepTo(frames, t)
  }
}

const canvasIn = (desert: HTMLElement): HTMLCanvasElement | null =>
  desert.querySelector('canvas')

const mustCanvas = (desert: HTMLElement): HTMLCanvasElement =>
  canvasIn(desert) ?? expect.unreachable('no dust devil canvas')

// The grains' column as handed to drawGrains on its latest frame.
const lastColumn = (): Parameters<typeof drawGrains>[2] => {
  const [[...call]] = vi.mocked(drawGrains).mock.calls.slice(-1)
  return call[2]
}

describe('spawnDustDevil, skipped', () => {
  it('stays calm for reduced motion, finishing on a microtask', async () => {
    const { desert } = setup([fakeCtx()])
    vi.mocked(prefersReducedMotion).mockReturnValueOnce(true)
    const onDone = vi.fn<() => void>()
    spawnDustDevil(desert, onDone)
    expect(onDone).not.toHaveBeenCalled()
    await Promise.resolve()
    expect(onDone).toHaveBeenCalledOnce()
    expect(canvasIn(desert)).toBeNull()
  })

  it('stays calm for reduced motion without a callback', () => {
    const { desert } = setup([fakeCtx()])
    vi.mocked(prefersReducedMotion).mockReturnValueOnce(true)
    spawnDustDevil(desert)
    expect(canvasIn(desert)).toBeNull()
  })

  it('gives up at once without a 2D canvas', () => {
    const { desert, frames } = setup([])
    const onDone = vi.fn<() => void>()
    spawnDustDevil(desert, onDone)
    expect(onDone).toHaveBeenCalledOnce()
    expect(canvasIn(desert)).toBeNull()
    expect(frames).toHaveLength(0)
    spawnDustDevil(desert)
    expect(canvasIn(desert)).toBeNull()
  })
})

describe('spawnDustDevil, spinning', () => {
  it('adds a hidden, pixel-ratio sized canvas and winds up', () => {
    const { ctx, desert } = spawn()
    const canvas = mustCanvas(desert)
    expect(canvas.className).toBe('lr-dust-devil')
    expect(canvas.getAttribute('aria-hidden')).toBe('true')
    expect([canvas.width, canvas.height]).toStrictEqual([800, 320])
    expect(ctx.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0)
    expect(windUp).toHaveBeenCalledOnce()
  })

  it('tints soft haze puffs in both dust tones', () => {
    const haze = fakeCtx()
    const { desert } = setup([fakeCtx(), haze, haze])
    spawnDustDevil(desert)
    expect(haze.stops).toContain('rgb(112 80 52 / 100%)')
    expect(haze.stops).toContain('rgb(146 112 78 / 0%)')
  })

  it('still spins with untinted haze', () => {
    const ctx = fakeCtx()
    const { desert, frames } = setup([ctx])
    spawnDustDevil(desert)
    stepTo(frames, 100)
    expect(ctx.drawImage).toHaveBeenCalledWith(
      expect.any(HTMLCanvasElement),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number)
    )
  })

  it('builds the column up from the ground over 1.5s', () => {
    const { ctx, frames } = spawn()
    stepTo(frames, 0)
    expect(ctx.drawImage).toHaveBeenCalledTimes(1 + 14)
    expect(lastColumn().grow).toBe(0)
    ctx.drawImage.mockClear()
    stepTo(frames, 1500)
    expect(ctx.drawImage).toHaveBeenCalledTimes(34 + 14)
    expect(lastColumn()).toMatchObject({ ground: 152, grow: 1, strength: 1 })
  })

  it('refits the canvas when it resizes', () => {
    const { ctx, desert } = spawn()
    vi.spyOn(HTMLCanvasElement.prototype, 'clientWidth', 'get').mockReturnValue(
      300
    )
    sizer.fit()
    expect(mustCanvas(desert).width).toBe(600)
    expect(ctx.setTransform).toHaveBeenCalledTimes(2)
  })
})

describe('spawnDustDevil, lifecycle', () => {
  it.each([
    [0.5, 1],
    [0.2, -1],
  ])('wanders off along the ground (random %d)', (random, dir) => {
    const { desert, frames } = setup([fakeCtx(), fakeCtx(), fakeCtx()])
    vi.mocked(Math.random).mockReturnValue(random)
    spawnDustDevil(desert)
    stepTo(frames, 0)
    const start = lastColumn().axis(0)
    stepTo(frames, 8000)
    expect(Math.sign(lastColumn().axis(0) - start)).toBe(dir)
  })

  it('flings grit off the base that falls back to the dirt', () => {
    const { ctx, frames } = spawn()
    runTo(frames, 0, 3000)
    const grit = ctx.fillRect.mock.calls
    expect(grit.length).toBeGreaterThan(20)
    expect(grit.map((box) => box.slice(2))).toStrictEqual(
      grit.map(() => [1.4, 1.4])
    )
    expect(Math.max(...grit.map(([, y]) => y))).toBeLessThanOrEqual(152 + 2)
  })

  it('lets short-lived grit fade out in mid-air', () => {
    const { ctx, frames } = spawn()
    // Side, life, vx, vy, x, y: brief grit thrown hard upward.
    const draws = [0.2, 0, 0.5, 0.99, 0.5, 0]
    let draw = 0
    vi.mocked(Math.random).mockImplementation(() => {
      draw += 1
      return draws[(draw - 1) % draws.length]
    })
    const inFlight: Array<number> = []
    for (let t = 1500; t <= 3000; t += 50) {
      ctx.fillRect.mockClear()
      stepTo(frames, t)
      inFlight.push(ctx.fillRect.mock.calls.length)
    }
    expect(Math.max(...inFlight)).toBeLessThanOrEqual(8)
    expect(Math.min(...inFlight.slice(10))).toBeGreaterThan(0)
  })

  it('collapses after 8.2s and cleans up after itself', () => {
    const onDone = vi.fn<() => void>()
    const { desert, frames } = spawn(onDone)
    runTo(frames, 0, 8150)
    expect(onDone).not.toHaveBeenCalled()
    stepTo(frames, 8200)
    expect(canvasIn(desert)).toBeNull()
    expect(sizer.disconnect).toHaveBeenCalledOnce()
    expect(windDown).toHaveBeenCalledOnce()
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('collapses without a callback', () => {
    const { desert, frames } = spawn()
    runTo(frames, 0, 8200)
    expect(canvasIn(desert)).toBeNull()
    expect(frames).toHaveLength(0)
  })
})
