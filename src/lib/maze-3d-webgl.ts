/**
 * Authentic Windows 95 3D Maze screensaver (SSMAZE.SCR).
 * Pure WebGL1 — zero external dependencies:
 * - Original SSMAZE.SCR textures in /screensaver/maze/ (brick wall, wood floor, ceiling tile,
 *   Windows Start logo, OpenGL logo, wandering rat sprite, floating smiley trophy)
 * - Recursive-backtracking perfect maze with right/left wall-following auto-solver
 * - Smooth first-person walking, 90-degree corner turns, and 180-degree dead-end turns
 * - 4 Platonic spinning gray polyhedra (Tetrahedron, Octahedron, Icosahedron, Dodecahedron)
 *   that roll the camera 180 degrees upside down on contact and flip wall-following hand
 * - Authentic wall-curtain rise/drop animation when reaching the Smiley exit trophy
 * - Optional translucent 2D vector mini-map overlay (classic SSMAZE.SCR Overlay option)
 */

export type MazeWallStyle = 'brick' | 'wood' | 'tile'

export type MazeSettings = {
  showMap: boolean
  wallStyle: MazeWallStyle
  lighting: boolean
}

const STORAGE_KEY = 'w95.maze.v1'

export const DEFAULT_MAZE_SETTINGS: MazeSettings = {
  showMap: false,
  wallStyle: 'brick',
  lighting: true,
}

const VALID_WALL_STYLES = new Set<MazeWallStyle>(['brick', 'wood', 'tile'])

export function loadMazeSettings(): MazeSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_MAZE_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<MazeSettings>
    return {
      showMap: typeof parsed.showMap === 'boolean' ? parsed.showMap : DEFAULT_MAZE_SETTINGS.showMap,
      wallStyle:
        parsed.wallStyle && VALID_WALL_STYLES.has(parsed.wallStyle)
          ? parsed.wallStyle
          : DEFAULT_MAZE_SETTINGS.wallStyle,
      lighting:
        typeof parsed.lighting === 'boolean' ? parsed.lighting : DEFAULT_MAZE_SETTINGS.lighting,
    }
  } catch {
    return { ...DEFAULT_MAZE_SETTINGS }
  }
}

export function saveMazeSettings(settings: MazeSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // ignore storage quota errors
  }
}

/* ============================================================================
 * WebGL1 Shaders (3D Textured + Polyhedron Shader & 2D Overlay Map Shader)
 * ========================================================================== */

const VERT_3D = `
attribute vec3 aPos;
attribute vec2 aUv;
attribute vec3 aColor;

uniform mat4 uProj;
uniform mat4 uView;
uniform mat4 uModel;
uniform vec3 uCamPos;
uniform float uLighting;

varying vec2 vUv;
varying vec3 vColor;
varying float vShade;

void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vUv = aUv;
  vColor = aColor;
  float dist = distance(wp.xyz, uCamPos);
  float atten = clamp(1.18 - dist * 0.085, 0.30, 1.0);
  vShade = mix(1.0, atten, uLighting);
  gl_Position = uProj * uView * wp;
}
`

const FRAG_3D = `
precision mediump float;

uniform sampler2D uTex;
uniform int uMode; // 0 = opaque textured, 1 = alpha-cutout sprite, 2 = translucent billboard, 3 = vertex color (polyhedron)
uniform float uAlpha;

varying vec2 vUv;
varying vec3 vColor;
varying float vShade;

void main() {
  if (uMode == 3) {
    gl_FragColor = vec4(vColor * vShade, 1.0);
    return;
  }

  vec4 tex = texture2D(uTex, vUv);
  if (uMode == 1) {
    if (tex.a < 0.25) discard;
    gl_FragColor = vec4(tex.rgb * vShade, 1.0);
    return;
  }
  if (uMode == 2) {
    if (tex.a < 0.08) discard;
    gl_FragColor = vec4(tex.rgb, tex.a * uAlpha);
    return;
  }
  gl_FragColor = vec4(tex.rgb * vShade, 1.0);
}
`

const VERT_2D = `
attribute vec2 aPos;
uniform vec4 uColor;
varying vec4 vColor;

void main() {
  vColor = uColor;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

const FRAG_2D = `
precision mediump float;
varying vec4 vColor;

void main() {
  gl_FragColor = vColor;
}
`

/* ============================================================================
 * Minimal Matrix Helpers (Column-Major Float32Array)
 * ========================================================================== */

function mat4Identity(): Float32Array {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
}

function mat4ScaleY(sy: number): Float32Array {
  return new Float32Array([1, 0, 0, 0, 0, sy, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
}

function mat4Perspective(fovRad: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fovRad * 0.5)
  const nf = 1 / (near - far)
  const m = new Float32Array(16)
  m[0] = f / aspect
  m[5] = f
  m[10] = (far + near) * nf
  m[11] = -1
  m[14] = 2 * far * near * nf
  return m
}

function mat4LookAt(
  eye: readonly [number, number, number],
  target: readonly [number, number, number],
  up: readonly [number, number, number],
): Float32Array {
  let zx = eye[0] - target[0]
  let zy = eye[1] - target[1]
  let zz = eye[2] - target[2]
  const zLen = Math.hypot(zx, zy, zz) || 1
  zx /= zLen
  zy /= zLen
  zz /= zLen

  let xx = up[1] * zz - up[2] * zy
  let xy = up[2] * zx - up[0] * zz
  let xz = up[0] * zy - up[1] * zx
  const xLen = Math.hypot(xx, xy, xz) || 1
  xx /= xLen
  xy /= xLen
  xz /= xLen

  const yx = zy * xz - zz * xy
  const yy = zz * xx - zx * xz
  const yz = zx * xy - zy * xx

  return new Float32Array([
    xx,
    yx,
    zx,
    0,
    xy,
    yy,
    zy,
    0,
    xz,
    yz,
    zz,
    0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1,
  ])
}

function mat4Billboard(
  x: number,
  y: number,
  z: number,
  yaw: number,
  width: number,
  height: number,
): Float32Array {
  // Quad lives in X in [-0.5, 0.5], Y in [0, 1], Z = 0; face the camera along -yaw
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  return new Float32Array([
    c * width,
    0,
    s * width,
    0,
    0,
    height,
    0,
    0,
    -s,
    0,
    c,
    0,
    x,
    y,
    z,
    1,
  ])
}

function mat4Polyhedron(
  x: number,
  y: number,
  z: number,
  spinY: number,
  spinX: number,
  scaleX: number,
  scaleY: number,
): Float32Array {
  const cy = Math.cos(spinY)
  const sy = Math.sin(spinY)
  const cx = Math.cos(spinX)
  const sx = Math.sin(spinX)

  const r00 = cy
  const r01 = sy * sx
  const r02 = sy * cx
  const r10 = 0
  const r11 = cx
  const r12 = -sx
  const r20 = -sy
  const r21 = cy * sx
  const r22 = cy * cx

  return new Float32Array([
    r00 * scaleX,
    r10 * scaleY,
    r20 * scaleX,
    0,
    r01 * scaleX,
    r11 * scaleY,
    r21 * scaleX,
    0,
    r02 * scaleX,
    r12 * scaleY,
    r22 * scaleX,
    0,
    x,
    y,
    z,
    1,
  ])
}

/* ============================================================================
 * Authentic SSMAZE.SCR 4 Platonic Flip Polyhedra
 * ========================================================================== */

const POLY_VERTS: readonly (readonly [number, number, number][])[] = [
  // 0: Tetrahedron
  [
    [0, 1.225, 0],
    [-0.5774, -0.4082, -1.0],
    [-0.5774, -0.4082, 1.0],
    [1.155, -0.4082, 0],
  ],
  // 1: Octahedron
  [
    [-1.414, 0, 0],
    [0, 0, 1.414],
    [0, -1.414, 0],
    [0, 1.414, 0],
    [0, 0, -1.414],
    [1.414, 0, 0],
  ],
  // 2: Icosahedron
  [
    [0, -1.902, 0],
    [0, 1.902, 0],
    [-1.701, -0.8507, 0],
    [1.701, 0.8507, 0],
    [1.376, -0.8507, -1.0],
    [1.376, -0.8507, 1.0],
    [-1.376, 0.8507, -1.0],
    [-1.376, 0.8507, 1.0],
    [-0.5257, -0.8507, -1.618],
    [-0.5257, -0.8507, 1.618],
    [0.5257, 0.8507, -1.618],
    [0.5257, 0.8507, 1.618],
  ],
  // 3: Dodecahedron
  [
    [-2.753, 0.5257, 0],
    [2.753, -0.5257, 0],
    [-0.8507, 0.5257, -2.618],
    [-0.8507, 0.5257, 2.618],
    [2.227, 0.5257, -1.618],
    [2.227, 0.5257, 1.618],
    [-0.5257, 2.227, -1.618],
    [-0.5257, 2.227, 1.618],
    [-1.376, -2.227, -1.0],
    [-1.376, -2.227, 1.0],
    [1.376, 2.227, -1.0],
    [1.376, 2.227, 1.0],
    [1.701, -2.227, 0],
    [-2.227, -0.5257, -1.618],
    [-2.227, -0.5257, 1.618],
    [-1.701, 2.227, 0],
    [0.5257, -2.227, -1.618],
    [0.5257, -2.227, 1.618],
    [0.8507, -0.5257, -2.618],
    [0.8507, -0.5257, 2.618],
  ],
]

const POLY_INDICES: readonly (readonly number[])[] = [
  [1, 2, 3, 2, 1, 0, 3, 0, 1, 0, 3, 2],
  [3, 4, 5, 3, 5, 1, 3, 1, 0, 3, 0, 4, 4, 0, 2, 4, 2, 5, 2, 0, 1, 5, 2, 1],
  [
    1, 11, 7, 1, 7, 6, 1, 6, 10, 1, 10, 3, 1, 3, 11, 4, 8, 0, 5, 4, 0, 9, 5, 0, 2, 9, 0, 8, 2, 0,
    11, 9, 7, 7, 2, 6, 6, 8, 10, 10, 4, 3, 3, 5, 11, 4, 10, 8, 5, 3, 4, 9, 11, 5, 2, 7, 9, 8, 6, 2,
  ],
  [
    14, 9, 8, 14, 8, 13, 14, 13, 0, 1, 5, 11, 1, 11, 10, 1, 10, 4, 4, 10, 6, 4, 6, 2, 4, 2, 18, 10,
    11, 7, 10, 7, 15, 10, 15, 6, 11, 5, 19, 11, 19, 3, 11, 3, 7, 5, 1, 12, 5, 12, 17, 5, 17, 19, 1,
    4, 18, 1, 18, 16, 1, 16, 12, 3, 19, 17, 3, 17, 9, 3, 9, 14, 17, 12, 16, 17, 16, 8, 17, 8, 9,
    16, 18, 2, 16, 2, 13, 16, 13, 8, 2, 6, 15, 2, 15, 0, 2, 0, 13, 15, 7, 3, 15, 3, 14, 15, 14, 0,
  ],
]

/* ============================================================================
 * Recursive Backtracking Perfect Maze Generator + BFS Farthest Cell Picker
 * ========================================================================== */

// Directions: 0 = North (-Z), 1 = East (+X), 2 = South (+Z), 3 = West (-X)
const DIR_DX = [0, 1, 0, -1] as const
const DIR_DZ = [-1, 0, 1, 0] as const

type MazeCell = [boolean, boolean, boolean, boolean] // true = passage open in [N, E, S, W]

function generateMaze(w: number, h: number): MazeCell[][] {
  const cells: MazeCell[][] = Array.from({ length: h }, () =>
    Array.from({ length: w }, () => [false, false, false, false] as MazeCell),
  )
  const visited: boolean[][] = Array.from({ length: h }, () => Array<boolean>(w).fill(false))

  const sx = Math.floor(Math.random() * w)
  const sz = Math.floor(Math.random() * h)
  visited[sz][sx] = true
  const stack: Array<[number, number]> = [[sx, sz]]

  while (stack.length > 0) {
    const [cx, cz] = stack[stack.length - 1]
    const candidates: Array<{ nx: number; nz: number; dir: number; opp: number }> = []
    for (let d = 0; d < 4; d++) {
      const nx = cx + DIR_DX[d]
      const nz = cz + DIR_DZ[d]
      if (nx >= 0 && nx < w && nz >= 0 && nz < h && !visited[nz][nx]) {
        candidates.push({ nx, nz, dir: d, opp: (d + 2) % 4 })
      }
    }
    if (candidates.length > 0) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)]
      cells[cz][cx][pick.dir] = true
      cells[pick.nz][pick.nx][pick.opp] = true
      visited[pick.nz][pick.nx] = true
      stack.push([pick.nx, pick.nz])
    } else {
      stack.pop()
    }
  }

  return cells
}

function findFarthestCell(
  cells: MazeCell[][],
  startX: number,
  startZ: number,
): { x: number; z: number } {
  const h = cells.length
  const w = cells[0].length
  const dist: number[][] = Array.from({ length: h }, () => Array<number>(w).fill(-1))
  dist[startZ][startX] = 0
  const queue: Array<[number, number]> = [[startX, startZ]]
  let bestX = startX
  let bestZ = startZ
  let bestD = 0

  while (queue.length > 0) {
    const [cx, cz] = queue.shift()!
    const d = dist[cz][cx]
    if (d > bestD) {
      bestD = d
      bestX = cx
      bestZ = cz
    }
    for (let dir = 0; dir < 4; dir++) {
      if (!cells[cz][cx][dir]) continue
      const nx = cx + DIR_DX[dir]
      const nz = cz + DIR_DZ[dir]
      if (dist[nz][nx] === -1) {
        dist[nz][nx] = d + 1
        queue.push([nx, nz])
      }
    }
  }
  return { x: bestX, z: bestZ }
}

/* ============================================================================
 * WebGL Mesh & Texture Helpers
 * ========================================================================== */

type SimpleMesh = {
  posBuf: WebGLBuffer
  uvBuf: WebGLBuffer
  colBuf: WebGLBuffer
  count: number
}

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type)
  if (!sh) return null
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh)
    return null
  }
  return sh
}

function createProgram(
  gl: WebGLRenderingContext,
  vsSrc: string,
  fsSrc: string,
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc)
  if (!vs || !fs) return null
  const prog = gl.createProgram()
  if (!prog) return null
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog)
    return null
  }
  return prog
}

function createSimpleMesh(
  gl: WebGLRenderingContext,
  pos: number[],
  uv: number[],
  col: number[],
): SimpleMesh | null {
  const posBuf = gl.createBuffer()
  const uvBuf = gl.createBuffer()
  const colBuf = gl.createBuffer()
  if (!posBuf || !uvBuf || !colBuf) return null

  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW)

  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW)

  gl.bindBuffer(gl.ARRAY_BUFFER, colBuf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW)

  return { posBuf, uvBuf, colBuf, count: pos.length / 3 }
}

function deleteSimpleMesh(gl: WebGLRenderingContext, mesh: SimpleMesh | null): void {
  if (!mesh) return
  gl.deleteBuffer(mesh.posBuf)
  gl.deleteBuffer(mesh.uvBuf)
  gl.deleteBuffer(mesh.colBuf)
}

function createPlaceholderTexture(
  gl: WebGLRenderingContext,
  r: number,
  g: number,
  b: number,
  a: number,
): WebGLTexture | null {
  const tex = gl.createTexture()
  if (!tex) return null
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([r, g, b, a]),
  )
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  return tex
}

function loadTextureImage(
  gl: WebGLRenderingContext,
  tex: WebGLTexture,
  src: string,
  repeat: boolean,
  isAlive: () => boolean,
): void {
  const img = new Image()
  img.onload = () => {
    if (!isAlive()) return
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
    if (repeat) {
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    }
  }
  img.src = src
}

function buildPolyhedronMeshes(gl: WebGLRenderingContext): SimpleMesh[] {
  const meshes: SimpleMesh[] = []
  for (let p = 0; p < POLY_VERTS.length; p++) {
    const verts = POLY_VERTS[p]
    const inds = POLY_INDICES[p]
    const pos: number[] = []
    const uv: number[] = []
    const col: number[] = []

    // Normalize max radius to 1.0
    let maxR = 0
    for (const v of verts) {
      const r = Math.hypot(v[0], v[1], v[2])
      if (r > maxR) maxR = r
    }
    const invR = 1 / (maxR || 1)

    for (let i = 0; i < inds.length; i += 3) {
      const v0 = verts[inds[i]]
      const v1 = verts[inds[i + 1]]
      const v2 = verts[inds[i + 2]]

      // Faceted directional lighting baked into authentic Win95 gray shades
      const e1x = v1[0] - v0[0]
      const e1y = v1[1] - v0[1]
      const e1z = v1[2] - v0[2]
      const e2x = v2[0] - v0[0]
      const e2y = v2[1] - v0[1]
      const e2z = v2[2] - v0[2]
      let nx = e1y * e2z - e1z * e2y
      let ny = e1z * e2x - e1x * e2z
      let nz = e1x * e2y - e1y * e2x
      const nLen = Math.hypot(nx, ny, nz) || 1
      nx /= nLen
      ny /= nLen
      nz /= nLen

      const ndotl = Math.abs(nx * 0.42 + ny * 0.78 + nz * 0.46)
      const faceIdxShade = ((i / 3) % 5) * 0.045
      const gray = Math.min(0.92, 0.34 + ndotl * 0.48 + faceIdxShade)

      for (const v of [v0, v1, v2]) {
        pos.push(v[0] * invR, v[1] * invR, v[2] * invR)
        uv.push(0, 0)
        col.push(gray, gray, gray * 1.03)
      }
    }

    const m = createSimpleMesh(gl, pos, uv, col)
    if (m) meshes.push(m)
  }
  return meshes
}

function buildBillboardMesh(gl: WebGLRenderingContext): SimpleMesh | null {
  const pos = [
    -0.5, 0, 0,
    0.5, 0, 0,
    0.5, 1, 0,
    -0.5, 0, 0,
    0.5, 1, 0,
    -0.5, 1, 0,
  ]
  const uv = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]
  const col = Array<number>(18).fill(1)
  return createSimpleMesh(gl, pos, uv, col)
}

function pushQuad(
  pos: number[],
  uv: number[],
  col: number[],
  p0: readonly [number, number, number],
  p1: readonly [number, number, number],
  p2: readonly [number, number, number],
  p3: readonly [number, number, number],
  uMax: number,
  vMax: number,
  shade: number,
): void {
  const pts = [p0, p1, p2, p0, p2, p3]
  const uvs: readonly [number, number][] = [
    [0, 0],
    [uMax, 0],
    [uMax, vMax],
    [0, 0],
    [uMax, vMax],
    [0, vMax],
  ]
  for (let i = 0; i < 6; i++) {
    pos.push(pts[i][0], pts[i][1], pts[i][2])
    uv.push(uvs[i][0], uvs[i][1])
    col.push(shade, shade, shade)
  }
}

function buildMazeGeometry(
  gl: WebGLRenderingContext,
  cells: MazeCell[][],
  wallH: number,
): { floorMesh: SimpleMesh; ceilMesh: SimpleMesh; wallMesh: SimpleMesh; mapLines: Float32Array } | null {
  const h = cells.length
  const w = cells[0].length

  const fPos: number[] = []
  const fUv: number[] = []
  const fCol: number[] = []
  pushQuad(fPos, fUv, fCol, [0, 0, 0], [w, 0, 0], [w, 0, h], [0, 0, h], w, h, 1)

  const cPos: number[] = []
  const cUv: number[] = []
  const cCol: number[] = []
  pushQuad(cPos, cUv, cCol, [0, wallH, h], [w, wallH, h], [w, wallH, 0], [0, wallH, 0], w, h, 1)

  const wPos: number[] = []
  const wUv: number[] = []
  const wCol: number[] = []
  const lineVerts: number[] = []

  for (let cz = 0; cz < h; cz++) {
    for (let cx = 0; cx < w; cx++) {
      const cell = cells[cz][cx]
      // North wall (-Z)
      if (!cell[0]) {
        pushQuad(
          wPos,
          wUv,
          wCol,
          [cx, 0, cz],
          [cx + 1, 0, cz],
          [cx + 1, wallH, cz],
          [cx, wallH, cz],
          1,
          1,
          1,
        )
        lineVerts.push(cx, cz, cx + 1, cz)
      }
      // East wall (+X)
      if (!cell[1]) {
        pushQuad(
          wPos,
          wUv,
          wCol,
          [cx + 1, 0, cz],
          [cx + 1, 0, cz + 1],
          [cx + 1, wallH, cz + 1],
          [cx + 1, wallH, cz],
          1,
          1,
          0.92,
        )
        lineVerts.push(cx + 1, cz, cx + 1, cz + 1)
      }
      // South wall (+Z)
      if (!cell[2]) {
        pushQuad(
          wPos,
          wUv,
          wCol,
          [cx + 1, 0, cz + 1],
          [cx, 0, cz + 1],
          [cx, wallH, cz + 1],
          [cx + 1, wallH, cz + 1],
          1,
          1,
          1,
        )
        lineVerts.push(cx, cz + 1, cx + 1, cz + 1)
      }
      // West wall (-X)
      if (!cell[3]) {
        pushQuad(
          wPos,
          wUv,
          wCol,
          [cx, 0, cz + 1],
          [cx, 0, cz],
          [cx, wallH, cz],
          [cx, wallH, cz + 1],
          1,
          1,
          0.92,
        )
        lineVerts.push(cx, cz, cx, cz + 1)
      }
    }
  }

  const floorMesh = createSimpleMesh(gl, fPos, fUv, fCol)
  const ceilMesh = createSimpleMesh(gl, cPos, cUv, cCol)
  const wallMesh = createSimpleMesh(gl, wPos, wUv, wCol)
  if (!floorMesh || !ceilMesh || !wallMesh) {
    deleteSimpleMesh(gl, floorMesh)
    deleteSimpleMesh(gl, ceilMesh)
    deleteSimpleMesh(gl, wallMesh)
    return null
  }

  return { floorMesh, ceilMesh, wallMesh, mapLines: new Float32Array(lineVerts) }
}

/* ============================================================================
 * Autonomous Wall-Following Walker (Shared by Player Camera & Wandering Rat)
 * ========================================================================== */

type Walker = {
  cellX: number
  cellZ: number
  dir: number // 0=N, 1=E, 2=S, 3=W
  x: number
  z: number
  yaw: number
  action: 'idle' | 'walk' | 'turn'
  fromX: number
  fromZ: number
  toX: number
  toZ: number
  fromYaw: number
  toYaw: number
  t: number
  duration: number
}

function createWalker(cellX: number, cellZ: number, dir: number): Walker {
  return {
    cellX,
    cellZ,
    dir,
    x: cellX + 0.5,
    z: cellZ + 0.5,
    yaw: (dir * Math.PI) / 2,
    action: 'idle',
    fromX: cellX + 0.5,
    fromZ: cellZ + 0.5,
    toX: cellX + 0.5,
    toZ: cellZ + 0.5,
    fromYaw: (dir * Math.PI) / 2,
    toYaw: (dir * Math.PI) / 2,
    t: 0,
    duration: 0.5,
  }
}

function chooseNextWalkerAction(
  walker: Walker,
  cells: MazeCell[][],
  followRight: boolean,
  walkDuration: number,
  turn90Duration: number,
  justTurned: boolean,
): boolean {
  const openings = cells[walker.cellZ][walker.cellX]
  const rightDir = (walker.dir + 1) % 4
  const leftDir = (walker.dir + 3) % 4
  const backDir = (walker.dir + 2) % 4

  // If we just finished turning toward an open passage, walk straight into it!
  if (justTurned && openings[walker.dir]) {
    const nx = walker.cellX + DIR_DX[walker.dir]
    const nz = walker.cellZ + DIR_DZ[walker.dir]
    walker.action = 'walk'
    walker.fromX = walker.x
    walker.fromZ = walker.z
    walker.toX = nx + 0.5
    walker.toZ = nz + 0.5
    walker.cellX = nx
    walker.cellZ = nz
    walker.t = 0
    walker.duration = walkDuration
    return false
  }

  const firstDir = followRight ? rightDir : leftDir
  const firstDelta = followRight ? Math.PI / 2 : -Math.PI / 2
  const secondDir = followRight ? leftDir : rightDir
  const secondDelta = followRight ? -Math.PI / 2 : Math.PI / 2

  if (openings[firstDir]) {
    walker.action = 'turn'
    walker.fromYaw = walker.yaw
    walker.toYaw = walker.yaw + firstDelta
    walker.dir = firstDir
    walker.t = 0
    walker.duration = turn90Duration
    return true
  }

  if (openings[walker.dir]) {
    const nx = walker.cellX + DIR_DX[walker.dir]
    const nz = walker.cellZ + DIR_DZ[walker.dir]
    walker.action = 'walk'
    walker.fromX = walker.x
    walker.fromZ = walker.z
    walker.toX = nx + 0.5
    walker.toZ = nz + 0.5
    walker.cellX = nx
    walker.cellZ = nz
    walker.t = 0
    walker.duration = walkDuration
    return false
  }

  if (openings[secondDir]) {
    walker.action = 'turn'
    walker.fromYaw = walker.yaw
    walker.toYaw = walker.yaw + secondDelta
    walker.dir = secondDir
    walker.t = 0
    walker.duration = turn90Duration
    return true
  }

  // Dead end: turn 180 degrees
  walker.action = 'turn'
  walker.fromYaw = walker.yaw
  walker.toYaw = walker.yaw + (followRight ? Math.PI : -Math.PI)
  walker.dir = backDir
  walker.t = 0
  walker.duration = turn90Duration * 1.55
  return true
}

/* ============================================================================
 * Main Pure WebGL1 3D Maze Entry Point
 * ========================================================================== */

export function runMaze3DWebGL(
  canvas: HTMLCanvasElement,
  isMini: boolean,
  settingsOverride?: MazeSettings,
): () => void {
  const gl = canvas.getContext('webgl', {
    antialias: true,
    alpha: false,
    depth: true,
    preserveDrawingBuffer: false,
  })
  if (!gl) return () => {}

  const prog3d = createProgram(gl, VERT_3D, FRAG_3D)
  const prog2d = createProgram(gl, VERT_2D, FRAG_2D)
  if (!prog3d || !prog2d) {
    if (prog3d) gl.deleteProgram(prog3d)
    if (prog2d) gl.deleteProgram(prog2d)
    return () => {}
  }

  const settings = settingsOverride ?? loadMazeSettings()

  const locPos3 = gl.getAttribLocation(prog3d, 'aPos')
  const locUv3 = gl.getAttribLocation(prog3d, 'aUv')
  const locCol3 = gl.getAttribLocation(prog3d, 'aColor')
  const uProj = gl.getUniformLocation(prog3d, 'uProj')
  const uView = gl.getUniformLocation(prog3d, 'uView')
  const uModel = gl.getUniformLocation(prog3d, 'uModel')
  const uCamPos = gl.getUniformLocation(prog3d, 'uCamPos')
  const uLighting = gl.getUniformLocation(prog3d, 'uLighting')
  const uTex = gl.getUniformLocation(prog3d, 'uTex')
  const uMode = gl.getUniformLocation(prog3d, 'uMode')
  const uAlpha = gl.getUniformLocation(prog3d, 'uAlpha')

  const locPos2 = gl.getAttribLocation(prog2d, 'aPos')
  const uColor2 = gl.getUniformLocation(prog2d, 'uColor')
  const markerBuf = gl.createBuffer()

  const billboardMesh = buildBillboardMesh(gl)
  const polyMeshes = buildPolyhedronMeshes(gl)
  if (!billboardMesh || polyMeshes.length === 0 || !markerBuf) {
    deleteSimpleMesh(gl, billboardMesh)
    polyMeshes.forEach((m) => deleteSimpleMesh(gl, m))
    gl.deleteProgram(prog3d)
    gl.deleteProgram(prog2d)
    return () => {}
  }

  // Load authentic SSMAZE.SCR textures
  let running = true
  const isAlive = () => running

  const texWall = createPlaceholderTexture(gl, 152, 62, 48, 255)
  const texFloor = createPlaceholderTexture(gl, 146, 112, 74, 255)
  const texCeil = createPlaceholderTexture(gl, 188, 188, 184, 255)
  const texStart = createPlaceholderTexture(gl, 0, 0, 0, 0)
  const texFin = createPlaceholderTexture(gl, 240, 220, 40, 0)
  const texOpenGL = createPlaceholderTexture(gl, 120, 170, 220, 0)
  const texRat = createPlaceholderTexture(gl, 140, 95, 65, 0)

  const allTextures = [texWall, texFloor, texCeil, texStart, texFin, texOpenGL, texRat].filter(
    (t): t is WebGLTexture => Boolean(t),
  )

  if (texWall) loadTextureImage(gl, texWall, '/screensaver/maze/wall.png', true, isAlive)
  if (texFloor) loadTextureImage(gl, texFloor, '/screensaver/maze/floor.png', true, isAlive)
  if (texCeil) loadTextureImage(gl, texCeil, '/screensaver/maze/ceiling.png', true, isAlive)
  if (texStart) loadTextureImage(gl, texStart, '/screensaver/maze/start.png', false, isAlive)
  if (texFin) loadTextureImage(gl, texFin, '/screensaver/maze/fin.png', false, isAlive)
  if (texOpenGL) loadTextureImage(gl, texOpenGL, '/screensaver/maze/opengl.png', false, isAlive)
  if (texRat) loadTextureImage(gl, texRat, '/screensaver/maze/rat.png', false, isAlive)

  const getWallTex = () => {
    if (settings.wallStyle === 'wood') return texFloor
    if (settings.wallStyle === 'tile') return texCeil
    return texWall
  }
  const getFloorTex = () => {
    if (settings.wallStyle === 'wood') return texWall
    return texFloor
  }
  const getCeilTex = () => {
    if (settings.wallStyle === 'tile') return texWall
    return texCeil
  }

  const MAZE_W = isMini ? 7 : 10
  const MAZE_H = isMini ? 7 : 10
  const WALL_H = 0.82
  const EYE_Y = WALL_H * 0.48

  type PolyItem = { x: number; z: number; kind: number }
  type PosterItem = { x: number; z: number }

  let cells: MazeCell[][] = []
  let floorMesh: SimpleMesh | null = null
  let ceilMesh: SimpleMesh | null = null
  let wallMesh: SimpleMesh | null = null
  let mapLineCount = 0

  let startX = 0
  let startZ = 0
  let finX = 0
  let finZ = 0
  let polys: PolyItem[] = []
  let openglLogos: PosterItem[] = []

  let player = createWalker(0, 0, 0)
  let playerJustTurned = false
  let rat = createWalker(0, 0, 0)
  let ratJustTurned = false

  let followRight = true
  let roll = 0
  let rollActive = false
  let rollStart = 0
  let rollTarget = 0
  let rollT = 0
  let pendingRemovePolyIdx = -1

  let wallHeightFrac = 0
  let phase: 'rising' | 'explore' | 'lowering' = 'rising'
  let polySpin = 0

  const buildNewMaze = () => {
    deleteSimpleMesh(gl, floorMesh)
    deleteSimpleMesh(gl, ceilMesh)
    deleteSimpleMesh(gl, wallMesh)

    cells = generateMaze(MAZE_W, MAZE_H)
    const built = buildMazeGeometry(gl, cells, WALL_H)
    if (!built) return
    floorMesh = built.floorMesh
    ceilMesh = built.ceilMesh
    wallMesh = built.wallMesh
    mapLineCount = built.mapLines.length / 2

    // Pick start cell & face an open corridor so Start logo greets you nicely
    startX = Math.floor(Math.random() * MAZE_W)
    startZ = Math.floor(Math.random() * MAZE_H)
    let startDir = 0
    for (let d = 0; d < 4; d++) {
      if (cells[startZ][startX][d]) {
        startDir = d
        break
      }
    }

    const far = findFarthestCell(cells, startX, startZ)
    finX = far.x
    finZ = far.z

    const freeCells: Array<[number, number]> = []
    for (let cz = 0; cz < MAZE_H; cz++) {
      for (let cx = 0; cx < MAZE_W; cx++) {
        if ((cx === startX && cz === startZ) || (cx === finX && cz === finZ)) continue
        freeCells.push([cx, cz])
      }
    }
    const takeFree = (): [number, number] | null => {
      if (freeCells.length === 0) return null
      const idx = Math.floor(Math.random() * freeCells.length)
      return freeCells.splice(idx, 1)[0]
    }

    const polyCount = isMini ? 3 : 5
    polys = []
    for (let i = 0; i < polyCount; i++) {
      const c = takeFree()
      if (c) polys.push({ x: c[0], z: c[1], kind: i % polyMeshes.length })
    }

    const glCount = isMini ? 1 : 3
    openglLogos = []
    for (let i = 0; i < glCount; i++) {
      const c = takeFree()
      if (c) openglLogos.push({ x: c[0], z: c[1] })
    }

    const ratCell = takeFree() ?? [finX, finZ]
    let ratDir = 0
    for (let d = 0; d < 4; d++) {
      if (cells[ratCell[1]][ratCell[0]][d]) {
        ratDir = d
        break
      }
    }

    player = createWalker(startX, startZ, startDir)
    // Back slightly into the starting cell so the floating Start logo is clearly visible as walls rise
    player.x -= DIR_DX[startDir] * 0.25
    player.z -= DIR_DZ[startDir] * 0.25
    playerJustTurned = false

    rat = createWalker(ratCell[0], ratCell[1], ratDir)
    ratJustTurned = false

    followRight = Math.random() < 0.5
    roll = 0
    rollActive = false
    pendingRemovePolyIdx = -1
    wallHeightFrac = 0.02
    phase = 'rising'
  }

  buildNewMaze()

  const drawMesh3D = (
    mesh: SimpleMesh,
    model: Float32Array,
    tex: WebGLTexture | null,
    mode: number,
    alpha = 1,
  ) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf)
    gl.enableVertexAttribArray(locPos3)
    gl.vertexAttribPointer(locPos3, 3, gl.FLOAT, false, 0, 0)

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvBuf)
    gl.enableVertexAttribArray(locUv3)
    gl.vertexAttribPointer(locUv3, 2, gl.FLOAT, false, 0, 0)

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.colBuf)
    gl.enableVertexAttribArray(locCol3)
    gl.vertexAttribPointer(locCol3, 3, gl.FLOAT, false, 0, 0)

    if (tex) {
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.uniform1i(uTex, 0)
    }

    gl.uniformMatrix4fv(uModel, false, model)
    gl.uniform1i(uMode, mode)
    gl.uniform1f(uAlpha, alpha)
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count)
  }

  const drawOverlayMap = (aspect: number) => {
    gl.useProgram(prog2d)
    gl.disable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

    // Centered classic translucent vector overlay occupying ~68% of viewport height
    const mapH = 1.32
    const mapW = mapH / Math.max(aspect, 0.5)
    const ox = -mapW * 0.5
    const oy = mapH * 0.5

    // Build transformed wall lines into markerBuf (small, < 500 floats)
    const linesNdc: number[] = []
    for (let cz = 0; cz < MAZE_H; cz++) {
      for (let cx = 0; cx < MAZE_W; cx++) {
        const cell = cells[cz][cx]
        const x0 = ox + (cx / MAZE_W) * mapW
        const x1 = ox + ((cx + 1) / MAZE_W) * mapW
        const y0 = oy - (cz / MAZE_H) * mapH
        const y1 = oy - ((cz + 1) / MAZE_H) * mapH
        if (!cell[0]) linesNdc.push(x0, y0, x1, y0)
        if (!cell[1]) linesNdc.push(x1, y0, x1, y1)
        if (!cell[2]) linesNdc.push(x0, y1, x1, y1)
        if (!cell[3]) linesNdc.push(x0, y0, x0, y1)
      }
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, markerBuf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(linesNdc), gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(locPos2)
    gl.vertexAttribPointer(locPos2, 2, gl.FLOAT, false, 0, 0)
    gl.uniform4f(uColor2, 1, 1, 1, 0.52)
    gl.drawArrays(gl.LINES, 0, linesNdc.length / 2)

    const toNdc = (wx: number, wz: number): [number, number] => [
      ox + (wx / MAZE_W) * mapW,
      oy - (wz / MAZE_H) * mapH,
    ]

    const drawMarkerTri = (
      wx: number,
      wz: number,
      yaw: number,
      size: number,
      r: number,
      g: number,
      b: number,
      a: number,
    ) => {
      const [cx, cy] = toNdc(wx, wz)
      const sx = (size / MAZE_W) * mapW
      const sy = (size / MAZE_H) * mapH
      const fx = Math.sin(yaw)
      const fy = Math.cos(yaw)
      const rx = Math.cos(yaw)
      const ry = -Math.sin(yaw)

      const verts = new Float32Array([
        cx + fx * sx * 1.15,
        cy + fy * sy * 1.15,
        cx - fx * sx * 0.75 - rx * sx * 0.65,
        cy - fy * sy * 0.75 - ry * sy * 0.65,
        cx - fx * sx * 0.75 + rx * sx * 0.65,
        cy - fy * sy * 0.75 + ry * sy * 0.65,
      ])
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW)
      gl.uniform4f(uColor2, r, g, b, a)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const drawMarkerDiamond = (
      wx: number,
      wz: number,
      size: number,
      r: number,
      g: number,
      b: number,
      a: number,
    ) => {
      const [cx, cy] = toNdc(wx, wz)
      const sx = (size / MAZE_W) * mapW
      const sy = (size / MAZE_H) * mapH
      const verts = new Float32Array([
        cx,
        cy + sy,
        cx - sx,
        cy,
        cx + sx,
        cy,
        cx,
        cy - sy,
        cx + sx,
        cy,
        cx - sx,
        cy,
      ])
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW)
      gl.uniform4f(uColor2, r, g, b, a)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
    }

    // Smiley exit marker (gold)
    drawMarkerDiamond(finX + 0.5, finZ + 0.5, 0.28, 1.0, 0.9, 0.15, 0.9)
    // Flip polyhedra (silver-gray)
    for (const p of polys) {
      drawMarkerDiamond(p.x + 0.5, p.z + 0.5, 0.2, 0.78, 0.78, 0.84, 0.82)
    }
    // Wandering rat (orange)
    drawMarkerTri(rat.x, rat.z, rat.yaw, 0.26, 1.0, 0.45, 0.15, 0.9)
    // Player camera (bright blue)
    drawMarkerTri(player.x, player.z, player.yaw, 0.34, 0.25, 0.6, 1.0, 0.95)

    gl.enable(gl.DEPTH_TEST)
  }

  let raf = 0
  let lastTs = performance.now()
  const walkDuration = isMini ? 0.62 : 0.72
  const turn90Duration = isMini ? 0.42 : 0.52

  const tick = (now: number) => {
    if (!running) return
    const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000))
    lastTs = now

    polySpin += dt * 1.9

    // Update maze state machine
    if (phase === 'rising') {
      wallHeightFrac = Math.min(1, wallHeightFrac + dt * 0.95)
      if (wallHeightFrac >= 1) {
        wallHeightFrac = 1
        phase = 'explore'
      }
    } else if (phase === 'lowering') {
      wallHeightFrac = Math.max(0, wallHeightFrac - dt * 1.05)
      if (wallHeightFrac <= 0) {
        buildNewMaze()
      }
    } else if (rollActive) {
      // Smooth 180-degree camera flip triggered by touching a gray polyhedron
      rollT = Math.min(1, rollT + dt * 0.95)
      const ease = 0.5 - 0.5 * Math.cos(rollT * Math.PI)
      roll = rollStart + (rollTarget - rollStart) * ease
      if (rollT >= 1) {
        rollActive = false
        roll = rollTarget % (Math.PI * 2)
        followRight = !followRight
        if (pendingRemovePolyIdx >= 0 && pendingRemovePolyIdx < polys.length) {
          polys.splice(pendingRemovePolyIdx, 1)
          pendingRemovePolyIdx = -1
        }
      }
    } else {
      // Advance player walker
      if (player.action === 'idle') {
        // Check if player reached Smiley exit trophy!
        if (player.cellX === finX && player.cellZ === finZ) {
          phase = 'lowering'
        } else {
          // Check if player entered a Polyhedron flip-rock cell!
          const hitPoly = polys.findIndex((p) => p.x === player.cellX && p.z === player.cellZ)
          if (hitPoly >= 0) {
            rollActive = true
            rollT = 0
            rollStart = roll
            rollTarget = roll + Math.PI
            pendingRemovePolyIdx = hitPoly
          } else {
            playerJustTurned = chooseNextWalkerAction(
              player,
              cells,
              followRight,
              walkDuration,
              turn90Duration,
              playerJustTurned,
            )
          }
        }
      } else {
        player.t = Math.min(1, player.t + dt / player.duration)
        if (player.action === 'walk') {
          player.x = player.fromX + (player.toX - player.fromX) * player.t
          player.z = player.fromZ + (player.toZ - player.fromZ) * player.t
        } else {
          const ease = 0.5 - 0.5 * Math.cos(player.t * Math.PI)
          player.yaw = player.fromYaw + (player.toYaw - player.fromYaw) * ease
        }
        if (player.t >= 1) {
          player.action = 'idle'
        }
      }

      // Advance wandering rat sprite independently
      if (rat.action === 'idle') {
        ratJustTurned = chooseNextWalkerAction(
          rat,
          cells,
          true,
          walkDuration * 0.72,
          turn90Duration * 0.45,
          ratJustTurned,
        )
      } else {
        rat.t = Math.min(1, rat.t + dt / rat.duration)
        if (rat.action === 'walk') {
          rat.x = rat.fromX + (rat.toX - rat.fromX) * rat.t
          rat.z = rat.fromZ + (rat.toZ - rat.fromZ) * rat.t
        } else {
          rat.yaw = rat.fromYaw + (rat.toYaw - rat.fromYaw) * rat.t
        }
        if (rat.t >= 1) {
          rat.action = 'idle'
        }
      }
    }

    // Render 3D scene
    const w = Math.max(1, canvas.width)
    const h = Math.max(1, canvas.height)
    const aspect = w / h

    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.depthMask(true)
    gl.disable(gl.CULL_FACE)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

    gl.useProgram(prog3d)

    const fx = Math.sin(player.yaw)
    const fz = -Math.cos(player.yaw)
    const rx = Math.cos(player.yaw)
    const rz = Math.sin(player.yaw)

    const eye: [number, number, number] = [player.x, EYE_Y, player.z]
    const target: [number, number, number] = [player.x + fx, EYE_Y, player.z + fz]
    const up: [number, number, number] = [rx * Math.sin(roll), Math.cos(roll), rz * Math.sin(roll)]

    const proj = mat4Perspective((76 * Math.PI) / 180, aspect, 0.04, 42)
    const view = mat4LookAt(eye, target, up)

    gl.uniformMatrix4fv(uProj, false, proj)
    gl.uniformMatrix4fv(uView, false, view)
    gl.uniform3f(uCamPos, eye[0], eye[1], eye[2])
    gl.uniform1f(uLighting, settings.lighting ? 1.0 : 0.0)

    const identity = mat4Identity()
    const wallScale = mat4ScaleY(wallHeightFrac)

    // 1. Floor & Ceiling (always full room envelope)
    if (floorMesh) drawMesh3D(floorMesh, identity, getFloorTex(), 0)
    if (ceilMesh) drawMesh3D(ceilMesh, identity, getCeilTex(), 0)

    // 2. Maze Walls (rising/lowering curtain scale)
    if (wallMesh && wallHeightFrac > 0.005) {
      drawMesh3D(wallMesh, wallScale, getWallTex(), 0)
    }

    // 3. Spinning 3D Gray Flip Polyhedra
    if (wallHeightFrac > 0.05) {
      for (const p of polys) {
        const pm = polyMeshes[p.kind % polyMeshes.length]
        const model = mat4Polyhedron(
          p.x + 0.5,
          WALL_H * 0.42 * wallHeightFrac,
          p.z + 0.5,
          polySpin,
          polySpin * 0.65,
          0.22,
          0.22 * wallHeightFrac,
        )
        drawMesh3D(pm, model, null, 3)
      }
    }

    // 4. Wandering Rat (opaque alpha-cutout sprite on floor)
    if (wallHeightFrac > 0.1) {
      const ratModel = mat4Billboard(
        rat.x,
        0.01,
        rat.z,
        player.yaw,
        0.48,
        0.42 * wallHeightFrac,
      )
      drawMesh3D(billboardMesh, ratModel, texRat, 1)
    }

    // 5. Translucent Floating Billboards (sorted back-to-front, depthMask off)
    type BillboardDraw = {
      x: number
      z: number
      y: number
      w: number
      h: number
      tex: WebGLTexture | null
      alpha: number
      distSq: number
    }

    const billboards: BillboardDraw[] = []
    if (wallHeightFrac > 0.08) {
      billboards.push({
        x: startX + 0.5,
        z: startZ + 0.5,
        y: WALL_H * 0.12 * wallHeightFrac,
        w: 0.7,
        h: WALL_H * 0.72 * wallHeightFrac,
        tex: texStart,
        alpha: 0.62,
        distSq: (startX + 0.5 - eye[0]) ** 2 + (startZ + 0.5 - eye[2]) ** 2,
      })

      billboards.push({
        x: finX + 0.5,
        z: finZ + 0.5,
        y: WALL_H * 0.18 * wallHeightFrac,
        w: 0.58,
        h: 0.58 * wallHeightFrac,
        tex: texFin,
        alpha: 0.74,
        distSq: (finX + 0.5 - eye[0]) ** 2 + (finZ + 0.5 - eye[2]) ** 2,
      })

      for (const glLogo of openglLogos) {
        billboards.push({
          x: glLogo.x + 0.5,
          z: glLogo.z + 0.5,
          y: WALL_H * 0.16 * wallHeightFrac,
          w: 0.68,
          h: 0.54 * wallHeightFrac,
          tex: texOpenGL,
          alpha: 0.62,
          distSq: (glLogo.x + 0.5 - eye[0]) ** 2 + (glLogo.z + 0.5 - eye[2]) ** 2,
        })
      }
    }

    billboards.sort((a, b) => b.distSq - a.distSq)
    gl.depthMask(false)
    for (const b of billboards) {
      const m = mat4Billboard(b.x, b.y, b.z, player.yaw, b.w, b.h)
      drawMesh3D(billboardMesh, m, b.tex, 2, b.alpha)
    }
    gl.depthMask(true)

    // 6. Optional Authentic 2D Translucent Overlay Map
    if (settings.showMap && mapLineCount > 0) {
      drawOverlayMap(aspect)
    }

    raf = requestAnimationFrame(tick)
  }

  raf = requestAnimationFrame(tick)

  return () => {
    running = false
    cancelAnimationFrame(raf)
    deleteSimpleMesh(gl, floorMesh)
    deleteSimpleMesh(gl, ceilMesh)
    deleteSimpleMesh(gl, wallMesh)
    deleteSimpleMesh(gl, billboardMesh)
    polyMeshes.forEach((m) => deleteSimpleMesh(gl, m))
    allTextures.forEach((t) => gl.deleteTexture(t))
    gl.deleteBuffer(markerBuf)
    gl.deleteProgram(prog3d)
    gl.deleteProgram(prog2d)
  }
}
