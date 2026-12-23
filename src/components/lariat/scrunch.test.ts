// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vite-plus/test'

import type { ScrunchGl } from './scrunch'
import { createScrunch } from './scrunch'
import { prepareMesh } from './scrunchGl'

const ATTRIBUTES = ['aPos', 'aUv', 'aShade']

const fakeGl = (): ScrunchGl => ({
  ARRAY_BUFFER: 34962,
  CLAMP_TO_EDGE: 33071,
  COLOR_BUFFER_BIT: 16384,
  COMPILE_STATUS: 35713,
  DYNAMIC_DRAW: 35048,
  ELEMENT_ARRAY_BUFFER: 34963,
  FLOAT: 5126,
  FRAGMENT_SHADER: 35632,
  LINEAR: 9729,
  LINK_STATUS: 35714,
  RGBA: 6408,
  STATIC_DRAW: 35044,
  TEXTURE_2D: 3553,
  TEXTURE_MAG_FILTER: 10240,
  TEXTURE_MIN_FILTER: 10241,
  TEXTURE_WRAP_S: 10242,
  TEXTURE_WRAP_T: 10243,
  TRIANGLES: 4,
  UNSIGNED_BYTE: 5121,
  UNSIGNED_SHORT: 5123,
  VERTEX_SHADER: 35633,
  attachShader: vi.fn<() => void>(),
  bindBuffer: vi.fn<() => void>(),
  bindTexture: vi.fn<() => void>(),
  bufferData: vi.fn<() => void>(),
  clear: vi.fn<() => void>(),
  clearColor: vi.fn<() => void>(),
  compileShader: vi.fn<() => void>(),
  createBuffer: vi.fn<() => WebGLBuffer>(() => ({})),
  createProgram: vi.fn<() => WebGLProgram>(() => ({})),
  createShader: vi.fn<() => WebGLShader | null>(() => ({})),
  createTexture: vi.fn<() => WebGLTexture>(() => ({})),
  drawElements: vi.fn<() => void>(),
  enableVertexAttribArray: vi.fn<() => void>(),
  getAttribLocation: vi.fn<(program: WebGLProgram, name: string) => number>(
    (_program, name) => ATTRIBUTES.indexOf(name)
  ),
  getProgramParameter: vi.fn<() => boolean>(() => true),
  getShaderParameter: vi.fn<() => boolean>(() => true),
  getUniformLocation: vi.fn<() => WebGLUniformLocation>(() => ({})),
  linkProgram: vi.fn<() => void>(),
  shaderSource: vi.fn<() => void>(),
  texImage2D: vi.fn<() => void>(),
  texParameteri: vi.fn<() => void>(),
  uniform2f: vi.fn<() => void>(),
  useProgram: vi.fn<() => void>(),
  vertexAttribPointer: vi.fn<() => void>(),
  viewport: vi.fn<() => void>(),
})

// Data handed to bufferData for the given buffer target.
const uploaded = (gl: ScrunchGl, target: number): Array<unknown> =>
  vi
    .mocked(gl.bufferData)
    .mock.calls.filter(([to]) => to === target)
    .map(([, data]) => data)

const loadedImage = (complete = true): HTMLImageElement => {
  const img = document.createElement('img')
  Object.defineProperty(img, 'complete', { value: complete })
  Object.defineProperty(img, 'naturalWidth', { value: 200 })
  Object.defineProperty(img, 'naturalHeight', { value: 100 })
  return img
}

describe('prepareMesh', () => {
  it('uploads two triangles per grid cell', () => {
    const gl = fakeGl()
    prepareMesh(gl, loadedImage(), { cols: 2, rows: 1 })
    expect(uploaded(gl, gl.ELEMENT_ARRAY_BUFFER)).toStrictEqual([
      new Uint16Array([0, 1, 3, 1, 4, 3, 1, 2, 4, 2, 5, 4]),
    ])
  })

  it('interleaves position, uv, and shade in 5-float vertices', () => {
    const gl = fakeGl()
    prepareMesh(gl, loadedImage(), { cols: 1, rows: 1 })
    expect(vi.mocked(gl.vertexAttribPointer).mock.calls).toStrictEqual([
      [0, 2, gl.FLOAT, false, 20, 0],
      [1, 2, gl.FLOAT, false, 20, 8],
      [2, 1, gl.FLOAT, false, 20, 16],
    ])
  })

  it('textures the image and returns the vertex buffer and size uniform', () => {
    const gl = fakeGl()
    const img = loadedImage()
    const mesh = prepareMesh(gl, img, { cols: 1, rows: 1 })
    const [vbo] = vi.mocked(gl.createBuffer).mock.results
    const [uSize] = vi.mocked(gl.getUniformLocation).mock.results
    expect(mesh).toStrictEqual({ uSize: uSize.value, vbo: vbo.value })
    expect(gl.getUniformLocation).toHaveBeenCalledWith({}, 'uSize')
    expect(vi.mocked(gl.texImage2D).mock.lastCall).toContain(img)
  })

  it('gives up if a shader cannot be created or compiled', () => {
    const gl = fakeGl()
    vi.mocked(gl.createShader).mockReturnValueOnce(null)
    expect(prepareMesh(gl, loadedImage(), { cols: 1, rows: 1 })).toBeNull()
    vi.mocked(gl.getShaderParameter).mockReturnValueOnce(false)
    expect(prepareMesh(gl, loadedImage(), { cols: 1, rows: 1 })).toBeNull()
    expect(gl.createProgram).not.toHaveBeenCalled()
  })

  it('gives up if the program fails to link', () => {
    const gl = fakeGl()
    vi.mocked(gl.getProgramParameter).mockReturnValueOnce(false)
    expect(prepareMesh(gl, loadedImage(), { cols: 1, rows: 1 })).toBeNull()
    expect(gl.useProgram).not.toHaveBeenCalled()
  })
})

const SIZE = { depth: 13, height: 100, pinchX: 50, pinchY: 0, width: 100 }

const vertsDrawn = (gl: ScrunchGl): Float32Array => {
  const [[, data]] = vi
    .mocked(gl.bufferData)
    .mock.calls.filter(([to]) => to === gl.ARRAY_BUFFER)
    .slice(-1)
  if (!ArrayBuffer.isView(data)) {
    throw new TypeError('no vertices uploaded')
  }
  return new Float32Array(data.buffer, data.byteOffset, data.byteLength / 4)
}

interface Portrait {
  gl: ScrunchGl
  img: HTMLImageElement
  photo: HTMLElement
  scrunch: ReturnType<typeof createScrunch>
}

const portrait = (img = loadedImage(), gl = fakeGl()): Portrait => {
  const photo = document.createElement('div')
  photo.append(img)
  const scrunch = createScrunch(photo, () => gl)
  return { gl, img, photo, scrunch }
}

const canvasIn = (photo: HTMLElement): Array<HTMLCanvasElement> => [
  ...photo.querySelectorAll('canvas'),
]

describe('createScrunch rendering', () => {
  it('swaps the image for the warped canvas once loaded', () => {
    const { gl, img, photo } = portrait()
    expect(canvasIn(photo)).toHaveLength(1)
    expect(img.style.opacity).toBe('0')
    expect(gl.drawElements).not.toHaveBeenCalled()
  })

  it('draws the mesh once per new amount', () => {
    const { gl, scrunch } = portrait()
    scrunch.setup(SIZE)
    scrunch.set(0.5)
    scrunch.set(0.5)
    expect(gl.drawElements).toHaveBeenCalledExactlyOnceWith(
      gl.TRIANGLES,
      48 * 48 * 6,
      gl.UNSIGNED_SHORT,
      0
    )
    expect(gl.uniform2f).toHaveBeenCalledWith({}, 100, 100)
    expect(gl.viewport).toHaveBeenCalledWith(0, 0, 100, 100)
    scrunch.setup(SIZE)
    scrunch.set(0.5)
    expect(gl.drawElements).toHaveBeenCalledTimes(2)
  })

  it('cover-fits the image onto a flat, evenly lit mesh at rest', () => {
    const { gl, scrunch } = portrait()
    scrunch.setup(SIZE)
    scrunch.set(0)
    const verts = vertsDrawn(gl)
    expect(verts).toHaveLength(49 * 49 * 5)
    expect(verts.slice(0, 5)).toStrictEqual(
      new Float32Array([0, 0, 0.25, 0, 1])
    )
    expect(verts.slice(-5)).toStrictEqual(
      new Float32Array([100, 100, 0.75, 1, 1])
    )
  })

  it('shades the folds around the pinch once scrunched', () => {
    const { gl, scrunch } = portrait()
    scrunch.setup(SIZE)
    scrunch.set(1)
    const shades = vertsDrawn(gl).filter((_, i) => i % 5 === 4)
    expect(Math.min(...shades)).toBeLessThan(1)
    expect(Math.min(...shades)).toBeGreaterThanOrEqual(0.5)
    expect(Math.max(...shades)).toBeLessThanOrEqual(1.3)
  })

  it('waits for the image to load before swapping', () => {
    const { img, photo } = portrait(loadedImage(false))
    expect(canvasIn(photo)).toHaveLength(0)
    img.dispatchEvent(new Event('load'))
    expect(canvasIn(photo)).toHaveLength(1)
  })

  it('keeps the plain image if the shaders fail', () => {
    const gl = fakeGl()
    vi.mocked(gl.getShaderParameter).mockReturnValue(false)
    const { img, photo } = portrait(loadedImage(), gl)
    expect(canvasIn(photo)).toHaveLength(0)
    expect(img.style.opacity).toBe('')
  })

  it('falls back to the plain image when the context is lost', () => {
    const { gl, img, photo, scrunch } = portrait()
    const [canvas] = canvasIn(photo)
    const lost = new Event('webglcontextlost', { cancelable: true })
    canvas.dispatchEvent(lost)
    expect(lost.defaultPrevented).toBe(true)
    expect(canvasIn(photo)).toHaveLength(0)
    expect(img.style.opacity).toBe('')
    scrunch.setup(SIZE)
    scrunch.set(1)
    expect(gl.drawElements).not.toHaveBeenCalled()
  })

  it('handles a lost context on a portrait with no image', () => {
    const canvases: Array<HTMLCanvasElement> = []
    const gl = fakeGl()
    const scrunch = createScrunch(document.createElement('div'), (canvas) => {
      canvases.push(canvas)
      return gl
    })
    const lost = new Event('webglcontextlost', { cancelable: true })
    canvases[0].dispatchEvent(lost)
    expect(lost.defaultPrevented).toBe(true)
    scrunch.setup(SIZE)
    expect(scrunch.set(1)).toContain('L50.0 13.0')
    expect(gl.drawElements).not.toHaveBeenCalled()
  })

  it('swaps back in when the context is restored', () => {
    const { photo } = portrait()
    const [canvas] = canvasIn(photo)
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
    canvas.dispatchEvent(new Event('webglcontextrestored'))
    expect(canvasIn(photo)).toStrictEqual([canvas])
  })
})
