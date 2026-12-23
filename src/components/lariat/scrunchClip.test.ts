// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { createScrunch } from './scrunch'

const SIZE = { depth: 13, height: 50, pinchX: 50, pinchY: 0, width: 100 }

const withoutGl = (): null => null

describe('createScrunch clip path', () => {
  it('traces the plain rectangle at rest', () => {
    const scrunch = createScrunch(document.createElement('div'), withoutGl)
    scrunch.setup(SIZE)
    expect(scrunch.set(0)).toMatch(
      /^M0\.0 0\.0.*L100\.0 0\.0.*L100\.0 50\.0.*L0\.0 50\.0.*Z$/u
    )
  })

  it.each([
    { edge: 'top', pinchX: 50, pinchY: 0, pulled: 'L50.0 13.0' },
    { edge: 'right', pinchX: 100, pinchY: 25, pulled: 'L87.0 25.0' },
    { edge: 'bottom', pinchX: 50, pinchY: 50, pulled: 'L50.0 37.0' },
    { edge: 'left', pinchX: 0, pinchY: 25, pulled: 'L13.0 25.0' },
  ])(
    'pulls the $edge edge in by the pinch depth',
    ({ pinchX, pinchY, pulled }) => {
      const scrunch = createScrunch(document.createElement('div'), withoutGl)
      scrunch.setup({ ...SIZE, pinchX, pinchY })
      expect(scrunch.set(0)).not.toContain(pulled)
      expect(scrunch.set(1)).toContain(pulled)
    }
  )

  it('rounds amounts to thousandths', () => {
    const scrunch = createScrunch(document.createElement('div'), withoutGl)
    scrunch.setup(SIZE)
    expect(scrunch.set(0.0004)).toBe(scrunch.set(0))
    expect(scrunch.set(0.9996)).toBe(scrunch.set(1))
  })

  it('rebuilds the clip after a new setup', () => {
    const scrunch = createScrunch(document.createElement('div'), withoutGl)
    scrunch.setup(SIZE)
    const shallow = scrunch.set(1)
    scrunch.setup({ ...SIZE, depth: 20 })
    expect(scrunch.set(1)).toContain('L50.0 20.0')
    expect(scrunch.set(1)).not.toBe(shallow)
  })

  it('asks the canvas for WebGL by default, keeping the image without it', () => {
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    onTestFinished(() => {
      getContext.mockRestore()
    })
    const photo = document.createElement('div')
    photo.append(document.createElement('img'))
    createScrunch(photo)
    expect(getContext).toHaveBeenCalledExactlyOnceWith('webgl', {
      antialias: true,
      premultipliedAlpha: true,
    })
    expect(photo.querySelectorAll('canvas')).toHaveLength(0)
  })

  it('sizes a hidden canvas for the capped pixel ratio', () => {
    onTestFinished(() => {
      vi.unstubAllGlobals()
    })
    vi.stubGlobal('devicePixelRatio', 3)
    const canvases: Array<HTMLCanvasElement> = []
    const scrunch = createScrunch(document.createElement('div'), (canvas) => {
      canvases.push(canvas)
      return null
    })
    scrunch.setup(SIZE)
    const [canvas] = canvases
    expect([canvas.width, canvas.height]).toStrictEqual([200, 100])
    expect(canvas.getAttribute('aria-hidden')).toBe('true')
  })
})
