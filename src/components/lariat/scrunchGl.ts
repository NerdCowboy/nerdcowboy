// WebGL plumbing for the scrunched portrait: a textured grid mesh whose vertices
// carry position, texture coordinate, and a shade factor (5 floats each).
const VERT = `attribute vec2 aPos;attribute vec2 aUv;attribute float aShade;uniform vec2 uSize;varying vec2 vUv;varying float vShade;void main(){vec2 c=aPos/uSize*2.0-1.0;gl_Position=vec4(c.x,-c.y,0.0,1.0);vUv=aUv;vShade=aShade;}`
const FRAG = `precision mediump float;uniform sampler2D uTex;varying vec2 vUv;varying float vShade;void main(){vec4 c=texture2D(uTex,vUv);gl_FragColor=vec4(c.rgb*vShade,c.a);}`

export interface Mesh {
  uSize: WebGLUniformLocation | null
  vbo: WebGLBuffer
}

export type MeshGl = Pick<
  WebGLRenderingContext,
  | 'ARRAY_BUFFER'
  | 'CLAMP_TO_EDGE'
  | 'COMPILE_STATUS'
  | 'ELEMENT_ARRAY_BUFFER'
  | 'FLOAT'
  | 'FRAGMENT_SHADER'
  | 'LINEAR'
  | 'LINK_STATUS'
  | 'RGBA'
  | 'STATIC_DRAW'
  | 'TEXTURE_2D'
  | 'TEXTURE_MAG_FILTER'
  | 'TEXTURE_MIN_FILTER'
  | 'TEXTURE_WRAP_S'
  | 'TEXTURE_WRAP_T'
  | 'UNSIGNED_BYTE'
  | 'VERTEX_SHADER'
  | 'attachShader'
  | 'bindBuffer'
  | 'bindTexture'
  | 'bufferData'
  | 'compileShader'
  | 'createBuffer'
  | 'createProgram'
  | 'createShader'
  | 'createTexture'
  | 'enableVertexAttribArray'
  | 'getAttribLocation'
  | 'getProgramParameter'
  | 'getShaderParameter'
  | 'getUniformLocation'
  | 'linkProgram'
  | 'shaderSource'
  | 'texImage2D'
  | 'texParameteri'
  | 'useProgram'
  | 'vertexAttribPointer'
>

const compileProgram = (g: MeshGl): WebGLProgram | null => {
  const shader = (type: number, src: string): WebGLShader | null => {
    const s = g.createShader(type)
    if (!s) {
      return null
    }
    g.shaderSource(s, src)
    g.compileShader(s)
    if (g.getShaderParameter(s, g.COMPILE_STATUS) === true) {
      return s
    }
    return null
  }
  const vs = shader(g.VERTEX_SHADER, VERT)
  const fs = shader(g.FRAGMENT_SHADER, FRAG)
  if (!vs || !fs) {
    return null
  }
  const prog = g.createProgram()
  g.attachShader(prog, vs)
  g.attachShader(prog, fs)
  g.linkProgram(prog)
  if (g.getProgramParameter(prog, g.LINK_STATUS) === true) {
    return prog
  }
  return null
}

const gridIndices = (cols: number, rows: number): Uint16Array => {
  const indices = new Uint16Array(cols * rows * 6)
  let n = 0
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      const a = j * (cols + 1) + i
      const b = a + 1
      const c = a + cols + 1
      const d = c + 1
      indices.set([a, b, c, b, d, c], n)
      n += 6
    }
  }
  return indices
}

export const prepareMesh = (
  gl: MeshGl,
  img: HTMLImageElement,
  { cols, rows }: { cols: number; rows: number }
): Mesh | null => {
  const prog = compileProgram(gl)
  if (!prog) {
    return null
  }
  gl.useProgram(prog)
  const vbo = gl.createBuffer()

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    gridIndices(cols, rows),
    gl.STATIC_DRAW
  )

  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  const stride = 5 * 4
  const attr = (name: string, size: number, offset: number): void => {
    const loc = gl.getAttribLocation(prog, name)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset)
  }
  attr('aPos', 2, 0)
  attr('aUv', 2, 8)
  attr('aShade', 1, 16)

  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)

  return { uSize: gl.getUniformLocation(prog, 'uSize'), vbo }
}
