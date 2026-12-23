// Mesh-warps the lassoed portrait: paper is pulled in and gathered toward the
// point where the rope grabs it, with fold ridges radiating from that point.
// The warp is rendered with WebGL; the silhouette is returned as an SVG path
// for clip-path so the paper edge pinches with the image.
import { clamp, pixelRatio } from './math'
import type { Mesh, MeshGl } from './scrunchGl'
import { prepareMesh } from './scrunchGl'

export type ScrunchGl = MeshGl &
  Pick<
    WebGLRenderingContext,
    | 'COLOR_BUFFER_BIT'
    | 'DYNAMIC_DRAW'
    | 'TRIANGLES'
    | 'UNSIGNED_SHORT'
    | 'clear'
    | 'clearColor'
    | 'drawElements'
    | 'uniform2f'
    | 'viewport'
  >

interface Pinch {
  nx: number
  ny: number
  x: number
  y: number
}

interface ScrunchSetup {
  depth: number
  height: number
  pinchX: number
  pinchY: number
  width: number
}

interface Scrunch {
  set: (amount: number) => string
  setup: (config: ScrunchSetup) => void
}

const COLS = 48
const ROWS = 48
const FOLD_REACH = 80
const LIGHT = ((): Array<number> => {
  const l = [-0.45, -0.6, 0.66]
  const m = Math.hypot(l[0], l[1], l[2])
  return l.map((v) => v / m)
})()

const webglFor = (canvas: HTMLCanvasElement): ScrunchGl | null =>
  canvas.getContext('webgl', {
    antialias: true,
    premultipliedAlpha: true,
  })

export const createScrunch = (
  photo: HTMLElement,
  contextFor: (canvas: HTMLCanvasElement) => ScrunchGl | null = webglFor
): Scrunch => {
  const img = photo.querySelector('img')
  let w = 0
  let h = 0
  let depth = 13
  let pinch: Pinch = { nx: -1, ny: 0, x: 0, y: 0 }
  let amount = 0
  let drawn = -1
  let clipAmount = -1
  let clip = ''

  const warpAt = (
    X: number,
    Y: number,
    amt: number
  ): { x: number; y: number; z: number } => {
    const tx = -pinch.ny
    const ty = pinch.nx
    const rx = X - pinch.x
    const ry = Y - pinch.y
    const a = rx * tx + ry * ty
    const b = Math.max(0, rx * pinch.nx + ry * pinch.ny)
    const r = Math.hypot(rx, ry)
    const pull =
      depth * amt * Math.exp(-(a * a) / (2 * 34 * 34)) * Math.exp(-b / 50)
    const gather =
      0.4 * amt * a * Math.exp(-(a * a) / (2 * 46 * 46)) * Math.exp(-b / 70)
    const theta = Math.atan2(a, b + 10)
    const env = amt * Math.exp(-r / FOLD_REACH) * (1 - Math.exp(-r / 14))
    const crease = (2 / Math.PI) * Math.asin(0.94 * Math.sin(theta * 5.2 + 0.9))
    const z = env * 5 * crease * (1 + 0.35 * Math.sin(theta * 2.3 + 1.1))
    let ax = 0
    let ay = 0
    if (r > 0.001) {
      ax = -ry / r
      ay = rx / r
    }
    return {
      x: X + pinch.nx * pull - tx * gather + ax * z * 0.45,
      y: Y + pinch.ny * pull - ty * gather + ay * z * 0.45,
      z,
    }
  }

  const clipFor = (amt: number): string => {
    const perimeter = 2 * (w + h)
    let d = ''
    for (let i = 0; i <= 240; i += 1) {
      const t = (i / 240) * perimeter
      let x = 0
      let y = h - (t - 2 * w - h)
      if (t < w) {
        x = t
        y = 0
      } else if (t < w + h) {
        x = w
        y = t - w
      } else if (t < 2 * w + h) {
        x = w - (t - w - h)
        y = h
      }
      const p = warpAt(x, y, amt)
      let cmd = 'M'
      if (i > 0) {
        cmd = 'L'
      }
      d += `${cmd}${p.x.toFixed(1)} ${p.y.toFixed(1)}`
    }
    return `${d}Z`
  }

  // WebGL renderer (optional: without it only the silhouette pinches)
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  const gl = contextFor(canvas)
  let mesh: Mesh | null = null
  const verts = new Float32Array((COLS + 1) * (ROWS + 1) * 5)
  const depths = new Float32Array((COLS + 1) * (ROWS + 1))

  // Surface slope from neighbouring grid depths (one-sided at the edges).
  const slope = (i: number, j: number): { zx: number; zy: number } => {
    const row = j * (COLS + 1)
    const left = Math.max(0, i - 1)
    const right = Math.min(COLS, i + 1)
    const up = Math.max(0, j - 1)
    const down = Math.min(ROWS, j + 1)
    return {
      zx:
        (depths[row + right] - depths[row + left]) /
        (((right - left) / COLS) * w),
      zy:
        (depths[down * (COLS + 1) + i] - depths[up * (COLS + 1) + i]) /
        (((down - up) / ROWS) * h),
    }
  }

  const draw = (): void => {
    if (!gl || !mesh || !img || !w || drawn === amount) {
      return
    }
    drawn = amount
    const iw = img.naturalWidth
    const ih = img.naturalHeight
    const cover = Math.max(w / iw, h / ih)
    const dw = iw * cover
    const dh = ih * cover
    const ox = (w - dw) / 2
    const oy = (h - dh) / 2
    let k = 0
    for (let j = 0; j <= ROWS; j += 1) {
      for (let i = 0; i <= COLS; i += 1) {
        const p = warpAt((i / COLS) * w, (j / ROWS) * h, amount)
        verts[k] = p.x
        verts[k + 1] = p.y
        depths[j * (COLS + 1) + i] = p.z
        k += 5
      }
    }
    k = 0
    for (let j = 0; j <= ROWS; j += 1) {
      for (let i = 0; i <= COLS; i += 1) {
        const X = (i / COLS) * w
        const Y = (j / ROWS) * h
        const { zx, zy } = slope(i, j)
        const nm = Math.hypot(zx, zy, 1)
        const lambert = (-zx * LIGHT[0] - zy * LIGHT[1] + LIGHT[2]) / nm
        const r = Math.hypot(X - pinch.x, Y - pinch.y)
        let shade = 1 + 1.15 * (lambert - LIGHT[2])
        shade *= 1 - 0.28 * Math.min(1.5, amount) * Math.exp(-r / 18)
        verts[k + 2] = (X - ox) / dw
        verts[k + 3] = (Y - oy) / dh
        verts[k + 4] = clamp(shade, 0.5, 1.3)
        k += 5
      }
    }
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(mesh.uSize, w, h)
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vbo)
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW)
    gl.drawElements(gl.TRIANGLES, COLS * ROWS * 6, gl.UNSIGNED_SHORT, 0)
  }

  // Lost contexts drop back to the plain image until the GPU hands one back.
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    mesh = null
    canvas.remove()
    if (img) {
      img.style.opacity = ''
    }
  })

  if (gl && img) {
    const init = (): void => {
      mesh = prepareMesh(gl, img, { cols: COLS, rows: ROWS })
      if (!mesh) {
        return
      }
      photo.append(canvas)
      drawn = -1
      draw()
      img.style.opacity = '0'
    }
    const initWhenLoaded = (): void => {
      if (img.complete && img.naturalWidth > 0) {
        init()
      } else {
        img.addEventListener('load', init, { once: true })
      }
    }
    canvas.addEventListener('webglcontextrestored', initWhenLoaded)
    initWhenLoaded()
  }

  return {
    set: (amt: number): string => {
      amount = Math.round(amt * 1000) / 1000
      draw()
      if (amount !== clipAmount) {
        clipAmount = amount
        clip = clipFor(amount)
      }
      return clip
    },
    setup: ({
      depth: pinchDepth,
      height,
      pinchX,
      pinchY,
      width,
    }: ScrunchSetup): void => {
      w = width
      h = height
      depth = pinchDepth
      const edges = [
        { d: pinchY, nx: 0, ny: 1, x: pinchX, y: 0 },
        { d: w - pinchX, nx: -1, ny: 0, x: w, y: pinchY },
        { d: h - pinchY, nx: 0, ny: -1, x: pinchX, y: h },
        { d: pinchX, nx: 1, ny: 0, x: 0, y: pinchY },
      ]
      const [firstEdge] = edges
      let closest = firstEdge
      for (const cur of edges) {
        if (Math.abs(cur.d) < Math.abs(closest.d)) {
          closest = cur
        }
      }
      pinch = { nx: closest.nx, ny: closest.ny, x: closest.x, y: closest.y }
      const dpr = pixelRatio()
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      drawn = -1
      clipAmount = -1
    },
  }
}
