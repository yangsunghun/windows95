/**
 * Authentic OpenGL 3D Pipes screensaver (Windows 95 OSR2 / 98 / NT SSPIPES.SCR).
 * Pure WebGL — zero external dependencies:
 * - Stationary dramatic close-up 3D perspective filling the viewport edge-to-edge
 * - Hardware Z-buffer + OpenGL distance fog fading deep pipes into black void
 * - Smooth 90-degree curved elbows + glossy spherical ball joints + occasional candy-stripe pipes
 * - High-gloss Blinn-Phong OpenGL shading with crisp specular & rim lighting
 */

const VERT_SRC = `
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec2 aUv;

uniform mat4 uProj;
uniform mat4 uView;
uniform mat4 uModel;
uniform mat3 uNormalMat;

varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec2 vUv;

void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(uNormalMat * aNorm);
  vUv = aUv;
  gl_Position = uProj * uView * wp;
}
`

const FRAG_SRC = `
precision mediump float;

uniform vec3 uColor;
uniform vec3 uCamPos;
uniform float uStripe;
uniform vec2 uResolution;
uniform int uClearMode;
uniform float uClearProgress;
uniform float uDissolveBlock;
uniform float uDissolveSeed;

varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec2 vUv;

void main() {
  // Iconic 1j01/pipes & Windows 95 SSPIPES.SCR 20x20px random-square dissolve
  if (uClearProgress > 0.0) {
    if (uClearMode == 1) {
      vec2 cell = floor(gl_FragCoord.xy / max(uDissolveBlock, 1.0));
      float h = fract(sin(dot(cell, vec2(127.1, 311.7)) + uDissolveSeed) * 43758.5453);
      if (h < uClearProgress) discard;
    } else {
      vec2 sp = gl_FragCoord.xy / max(uResolution, vec2(1.0));
      if (uClearMode == 2 && sp.x < uClearProgress) discard;
      if (uClearMode == 3 && (1.0 - sp.x) < uClearProgress) discard;
      if (uClearMode == 4 && (1.0 - sp.y) < uClearProgress) discard;
    }
  }

  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorldPos);

  // Optional classic candy-cane barber-pole stripe texture
  vec3 baseCol = uColor;
  if (uStripe > 0.5) {
    float band = fract(vUv.x * 2.0 + vUv.y * 1.5);
    baseCol = band < 0.5 ? vec3(0.95, 0.12, 0.12) : vec3(0.98, 0.98, 1.0);
  }

  // Exact 1j01/pipes lighting: DirectionalLight(0xffffff, 0.9) at (-1.2, 1.5, 0.5)
  vec3 L1 = normalize(vec3(-1.2, 1.5, 0.5));
  float diff1 = max(dot(N, L1), 0.0) * 0.90;
  vec3 H1 = normalize(L1 + V);
  float spec1 = pow(max(dot(N, H1), 0.0), 96.0);

  // Subtle fill light so opposite sides retain clean cylindrical form
  vec3 L2 = normalize(vec3(0.8, -0.6, 0.7));
  float diff2 = max(dot(N, L2), 0.0) * 0.18;

  // Authentic 1j01/pipes MeshPhongMaterial: emissive = color * 0.28, specular = #a9fcff
  vec3 emissive = baseCol * 0.26;
  vec3 ambient = baseCol * 0.08;
  vec3 specular = vec3(0.663, 0.988, 1.0) * (spec1 * 0.85);

  vec3 finalCol = min(emissive + ambient + baseCol * (diff1 + diff2) + specular, vec3(1.0));
  gl_FragColor = vec4(finalCol, 1.0);
}
`

type MeshData = {
  posBuf: WebGLBuffer
  normBuf: WebGLBuffer
  uvBuf: WebGLBuffer
  idxBuf: WebGLBuffer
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

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC)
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

function uploadMesh(
  gl: WebGLRenderingContext,
  positions: number[],
  normals: number[],
  uvs: number[],
  indices: number[],
): MeshData | null {
  const posBuf = gl.createBuffer()
  const normBuf = gl.createBuffer()
  const uvBuf = gl.createBuffer()
  const idxBuf = gl.createBuffer()
  if (!posBuf || !normBuf || !uvBuf || !idxBuf) return null

  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW)

  gl.bindBuffer(gl.ARRAY_BUFFER, normBuf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW)

  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW)

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW)

  return { posBuf, normBuf, uvBuf, idxBuf, count: indices.length }
}

/** Unit cylinder along +Z from z=0 to z=1, radius=1 */
function createCylinderMesh(gl: WebGLRenderingContext, radialSegs = 28): MeshData | null {
  const pos: number[] = []
  const norm: number[] = []
  const uv: number[] = []
  const idx: number[] = []

  for (let i = 0; i <= radialSegs; i++) {
    const u = i / radialSegs
    const a = u * Math.PI * 2
    const cx = Math.cos(a)
    const cy = Math.sin(a)
    pos.push(cx, cy, 0)
    norm.push(cx, cy, 0)
    uv.push(u, 0)

    pos.push(cx, cy, 1)
    norm.push(cx, cy, 0)
    uv.push(u, 1)
  }

  for (let i = 0; i < radialSegs; i++) {
    const a = i * 2
    const b = a + 1
    const c = a + 2
    const d = a + 3
    idx.push(a, c, b, b, c, d)
  }

  return uploadMesh(gl, pos, norm, uv, idx)
}

/** Unit sphere centered at origin, radius=1 */
function createSphereMesh(gl: WebGLRenderingContext, segs = 24, rings = 16): MeshData | null {
  const pos: number[] = []
  const norm: number[] = []
  const uv: number[] = []
  const idx: number[] = []

  for (let r = 0; r <= rings; r++) {
    const v = r / rings
    const phi = v * Math.PI
    const sp = Math.sin(phi)
    const cp = Math.cos(phi)
    for (let s = 0; s <= segs; s++) {
      const u = s / segs
      const theta = u * Math.PI * 2
      const nx = sp * Math.cos(theta)
      const ny = cp
      const nz = sp * Math.sin(theta)
      pos.push(nx, ny, nz)
      norm.push(nx, ny, nz)
      uv.push(u, v)
    }
  }

  const row = segs + 1
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * row + s
      const b = a + row
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }

  return uploadMesh(gl, pos, norm, uv, idx)
}

/**
 * Procedural Utah Teapot Easter Egg mesh (body lathe + lid + knob + curved spout + handle),
 * unit-normalized to radius ~1 so it scales cleanly to ballJointRadius just like SSPIPES.SCR / 1j01/pipes.
 */
function createTeapotMesh(gl: WebGLRenderingContext): MeshData | null {
  const pos: number[] = []
  const norm: number[] = []
  const uv: number[] = []
  const idx: number[] = []

  // 1. Lathe body + lid + finial knob (radius, y) profile
  const profile: readonly [number, number][] = [
    [0.01, -0.78],
    [0.58, -0.78],
    [0.86, -0.52],
    [1.02, -0.14],
    [0.98, 0.22],
    [0.74, 0.50],
    [0.56, 0.58],
    [0.64, 0.66],
    [0.54, 0.72],
    [0.24, 0.82],
    [0.10, 0.86],
    [0.18, 0.96],
    [0.14, 1.06],
    [0.01, 1.09],
  ]

  const latheSegs = 18
  const latheStart = pos.length / 3
  for (let r = 0; r < profile.length; r++) {
    const [rad, y] = profile[r]
    const prev = profile[Math.max(0, r - 1)]
    const next = profile[Math.min(profile.length - 1, r + 1)]
    const dr = next[0] - prev[0]
    const dy = next[1] - prev[1]
    const nLen = Math.hypot(dy, -dr) || 1
    const nr = dy / nLen
    const ny = -dr / nLen

    for (let s = 0; s <= latheSegs; s++) {
      const u = s / latheSegs
      const a = u * Math.PI * 2
      const ca = Math.cos(a)
      const sa = Math.sin(a)
      pos.push(rad * ca, y, rad * sa)
      norm.push(nr * ca, ny, nr * sa)
      uv.push(u, r / (profile.length - 1))
    }
  }

  const row = latheSegs + 1
  for (let r = 0; r < profile.length - 1; r++) {
    for (let s = 0; s < latheSegs; s++) {
      const a = latheStart + r * row + s
      const b = a + row
      idx.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }

  // Helper to sweep a circular tube along a 2D curve in the XY plane (z=0)
  const addCurveTube = (pts: readonly [number, number, number][], radialSegs: number) => {
    const start = pos.length / 3
    for (let i = 0; i < pts.length; i++) {
      const [px, py, rad] = pts[i]
      const prev = pts[Math.max(0, i - 1)]
      const next = pts[Math.min(pts.length - 1, i + 1)]
      const tx = next[0] - prev[0]
      const ty = next[1] - prev[1]
      const tLen = Math.hypot(tx, ty) || 1
      // Outward in-plane normal perpendicular to tangent
      const nx0 = -ty / tLen
      const ny0 = tx / tLen
      for (let j = 0; j <= radialSegs; j++) {
        const u = j / radialSegs
        const phi = u * Math.PI * 2
        const cp = Math.cos(phi)
        const sp = Math.sin(phi)
        const nx = nx0 * cp
        const ny = ny0 * cp
        const nz = sp
        pos.push(px + nx * rad, py + ny * rad, nz * rad)
        norm.push(nx, ny, nz)
        uv.push(u, i / (pts.length - 1))
      }
    }
    const rLen = radialSegs + 1
    for (let i = 0; i < pts.length - 1; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = start + i * rLen + j
        const b = a + rLen
        idx.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  }

  // 2. Classic S-curved Spout (+X side)
  addCurveTube(
    [
      [0.72, -0.22, 0.25],
      [1.06, -0.14, 0.20],
      [1.28, 0.10, 0.15],
      [1.42, 0.42, 0.12],
      [1.58, 0.56, 0.10],
    ],
    10,
  )

  // 3. Classic C-curved Handle (-X side)
  addCurveTube(
    [
      [-0.64, 0.44, 0.11],
      [-1.08, 0.48, 0.11],
      [-1.34, 0.26, 0.11],
      [-1.34, -0.06, 0.11],
      [-1.12, -0.34, 0.11],
      [-0.78, -0.44, 0.11],
    ],
    10,
  )

  return uploadMesh(gl, pos, norm, uv, idx)
}

/**
 * 90-degree quarter-torus elbow connecting (-bendR, 0, 0) pointing +X
 * smoothly around to (0, bendR, 0) pointing +Y, with tube radius `pipeR`.
 */
function createElbowMesh(
  gl: WebGLRenderingContext,
  bendR: number,
  pipeR: number,
  arcSegs = 16,
  radialSegs = 24,
): MeshData | null {
  const pos: number[] = []
  const norm: number[] = []
  const uv: number[] = []
  const idx: number[] = []

  for (let i = 0; i <= arcSegs; i++) {
    const frac = i / arcSegs
    const t = -Math.PI * 0.5 + frac * (Math.PI * 0.5)
    const ct = Math.cos(t)
    const st = Math.sin(t)
    const cx = -bendR + bendR * ct
    const cy = bendR + bendR * st

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs
      const phi = u * Math.PI * 2
      const cp = Math.cos(phi)
      const sp = Math.sin(phi)

      const nx = ct * cp
      const ny = st * cp
      const nz = sp

      pos.push(cx + pipeR * nx, cy + pipeR * ny, pipeR * nz)
      norm.push(nx, ny, nz)
      uv.push(u, frac * 0.8)
    }
  }

  const row = radialSegs + 1
  for (let i = 0; i < arcSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * row + j
      const b = a + row
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }

  return uploadMesh(gl, pos, norm, uv, idx)
}

/* ============================================================================
 * 4x4 Matrix Helpers (Column-Major)
 * ========================================================================== */
function mat4Perspective(fovRad: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1.0 / Math.tan(fovRad / 2)
  const nf = 1 / (near - far)
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ])
}

function mat4LookAt(
  eye: readonly [number, number, number],
  center: readonly [number, number, number],
  up: readonly [number, number, number],
): Float32Array {
  let zx = eye[0] - center[0]
  let zy = eye[1] - center[1]
  let zz = eye[2] - center[2]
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
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1,
  ])
}

function mat4Sphere(x: number, y: number, z: number, r: number): Float32Array {
  return new Float32Array([
    r, 0, 0, 0,
    0, r, 0, 0,
    0, 0, r, 0,
    x, y, z, 1,
  ])
}

function mat4Cylinder(
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  r: number,
  len: number,
): Float32Array {
  let ux = 0
  let uy = 1
  let uz = 0
  if (Math.abs(dy) > 0.5) {
    ux = 1
    uy = 0
    uz = 0
  }
  const xx = uy * dz - uz * dy
  const xy = uz * dx - ux * dz
  const xz = ux * dy - uy * dx
  const yx = dy * xz - dz * xy
  const yy = dz * xx - dx * xz
  const yz = dx * xy - dy * xx

  return new Float32Array([
    xx * r, xy * r, xz * r, 0,
    yx * r, yy * r, yz * r, 0,
    dx * len, dy * len, dz * len, 0,
    x, y, z, 1,
  ])
}

function mat4Elbow(
  cx: number,
  cy: number,
  cz: number,
  inDir: readonly [number, number, number],
  outDir: readonly [number, number, number],
): Float32Array {
  const zx = inDir[1] * outDir[2] - inDir[2] * outDir[1]
  const zy = inDir[2] * outDir[0] - inDir[0] * outDir[2]
  const zz = inDir[0] * outDir[1] - inDir[1] * outDir[0]
  return new Float32Array([
    inDir[0], inDir[1], inDir[2], 0,
    outDir[0], outDir[1], outDir[2], 0,
    zx, zy, zz, 0,
    cx, cy, cz, 1,
  ])
}

function normalMatFromModel(m: Float32Array): Float32Array {
  const l0 = Math.hypot(m[0], m[1], m[2]) || 1
  const l1 = Math.hypot(m[4], m[5], m[6]) || 1
  const l2 = Math.hypot(m[8], m[9], m[10]) || 1
  return new Float32Array([
    m[0] / l0, m[1] / l0, m[2] / l0,
    m[4] / l1, m[5] / l1, m[6] / l1,
    m[8] / l2, m[9] / l2, m[10] / l2,
  ])
}

// Authentic Windows 95 / 98 OpenGL SSPIPES.SCR jewel-tone palette
const SSPIPES_COLORS: readonly [number, number, number][] = [
  [0.88, 0.14, 0.14], // ruby red
  [0.14, 0.48, 0.94], // sapphire blue
  [0.12, 0.78, 0.28], // bright emerald
  [0.95, 0.80, 0.10], // chrome yellow
  [0.10, 0.78, 0.80], // turquoise
  [0.78, 0.18, 0.82], // magenta-purple
  [0.94, 0.44, 0.08], // bright orange
  [0.78, 0.80, 0.84], // polished steel
]

const CARDINALS: readonly [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
]

function mat4Teapot(x: number, y: number, z: number, size: number): Float32Array {
  const rx = (Math.floor(Math.random() * 4) * Math.PI) / 2
  const ry = (Math.floor(Math.random() * 4) * Math.PI) / 2
  const rz = (Math.floor(Math.random() * 4) * Math.PI) / 2
  const cx = Math.cos(rx)
  const sx = Math.sin(rx)
  const cy = Math.cos(ry)
  const sy = Math.sin(ry)
  const cz = Math.cos(rz)
  const sz = Math.sin(rz)

  const r00 = cz * cy
  const r01 = cz * sy * sx - sz * cx
  const r02 = cz * sy * cx + sz * sx
  const r10 = sz * cy
  const r11 = sz * sy * sx + cz * cx
  const r12 = sz * sy * cx - cz * sx
  const r20 = -sy
  const r21 = cy * sx
  const r22 = cy * cx

  return new Float32Array([
    r00 * size,
    r10 * size,
    r20 * size,
    0,
    r01 * size,
    r11 * size,
    r21 * size,
    0,
    r02 * size,
    r12 * size,
    r22 * size,
    0,
    x,
    y,
    z,
    1,
  ])
}

/** Exact 1j01/pipes look(): 50% head-on (0,0,dist), 50% random angle on sphere of radius dist */
function pickCameraEye(isMini: boolean, preferHeadOn = false): [number, number, number] {
  const dist = isMini ? 11.2 : 14.0
  if (preferHeadOn || Math.random() < 0.5) {
    return [0, 0, dist]
  }
  const theta = Math.random() * Math.PI * 2
  // Clamp polar tilt so lookAt(up=[0,1,0]) stays well-conditioned
  const yNorm = (Math.random() - 0.5) * 1.4
  const rHoriz = Math.sqrt(Math.max(0.1, 1 - yNorm * yNorm))
  return [Math.cos(theta) * rHoriz * dist, yNorm * dist, Math.sin(theta) * rHoriz * dist]
}

type JointStyle = 'mixed' | 'ball' | 'elbow'
const JOINT_STYLE_CYCLE: readonly JointStyle[] = ['mixed', 'ball', 'elbow']

type DrawItem =
  | {
      kind: 'cyl'
      model: Float32Array
      color: readonly [number, number, number]
      stripe: boolean
    }
  | {
      kind: 'sph'
      model: Float32Array
      color: readonly [number, number, number]
      stripe: boolean
    }
  | {
      kind: 'elbow'
      model: Float32Array
      color: readonly [number, number, number]
      stripe: boolean
    }
  | {
      kind: 'teapot'
      model: Float32Array
      color: readonly [number, number, number]
      stripe: boolean
    }

export function runPipes3DWebGL(
  canvas: HTMLCanvasElement,
  isMini: boolean,
): () => void {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false })
  if (!gl) return () => {}

  const prog = createProgram(gl)
  if (!prog) return () => {}

  // Exact 1j01/pipes proportions: pipeRadius = 0.20, ballJointRadius = 0.30 (1.5x)
  const PIPE_R = 0.2
  const BEND_R = 0.5
  const BALL_R = PIPE_R * 1.5
  const TEAPOT_SIZE = BALL_R * 1.15

  const cylMesh = createCylinderMesh(gl, isMini ? 12 : 22)
  const sphMesh = createSphereMesh(gl, isMini ? 12 : 18, isMini ? 8 : 14)
  const elbowMesh = createElbowMesh(gl, BEND_R, PIPE_R, isMini ? 8 : 14, isMini ? 12 : 20)
  const teapotMesh = createTeapotMesh(gl)

  if (!cylMesh || !sphMesh || !elbowMesh || !teapotMesh) {
    gl.deleteProgram(prog)
    return () => {}
  }

  const aPos = gl.getAttribLocation(prog, 'aPos')
  const aNorm = gl.getAttribLocation(prog, 'aNorm')
  const aUv = gl.getAttribLocation(prog, 'aUv')
  const uProj = gl.getUniformLocation(prog, 'uProj')
  const uView = gl.getUniformLocation(prog, 'uView')
  const uModel = gl.getUniformLocation(prog, 'uModel')
  const uNormalMat = gl.getUniformLocation(prog, 'uNormalMat')
  const uColor = gl.getUniformLocation(prog, 'uColor')
  const uCamPos = gl.getUniformLocation(prog, 'uCamPos')
  const uStripe = gl.getUniformLocation(prog, 'uStripe')
  const uResolution = gl.getUniformLocation(prog, 'uResolution')
  const uClearMode = gl.getUniformLocation(prog, 'uClearMode')
  const uClearProgress = gl.getUniformLocation(prog, 'uClearProgress')
  const uDissolveBlock = gl.getUniformLocation(prog, 'uDissolveBlock')
  const uDissolveSeed = gl.getUniformLocation(prog, 'uDissolveSeed')

  // Dense 3D lattice matching 1j01/pipes [-10..10]^3 feel
  const GX = isMini ? 13 : 19
  const GY = isMini ? 11 : 17
  const GZ = isMini ? 13 : 19

  const occupied = new Set<string>()
  const items: DrawItem[] = []

  type GrowingSeg = {
    startX: number
    startY: number
    startZ: number
    dx: number
    dy: number
    dz: number
    fullLen: number
    curLen: number
    color: readonly [number, number, number]
    stripe: boolean
  }

  type PipeRunner = {
    x: number
    y: number
    z: number
    prevDirIdx: number
    curDirIdx: number
    color: readonly [number, number, number]
    stripe: boolean
    activeSeg: GrowingSeg | null
    finished: boolean
  }

  let runners: PipeRunner[] = []
  let colorCursor = 0
  let segCount = 0
  let pipeCount = 0
  let phase: 'growing' | 'hold' | 'clearing' = 'growing'
  let phaseTimer = 0
  let sceneElapsed = 0
  let sceneDuration = isMini ? 13 : 18
  let clearMode = 1
  let clearProgress = 0
  let dissolveSeed = Math.random() * 100
  let jointCycleIdx = 0
  let currentJointStyle: JointStyle = 'mixed'
  let candyCaneScene = false
  let cameraEye: [number, number, number] = pickCameraEye(isMini, true)
  let sceneIndex = 0

  const gridKey = (x: number, y: number, z: number) => `${x},${y},${z}`
  const toWorld = (gx: number, gy: number, gz: number): [number, number, number] => [
    gx - (GX - 1) / 2,
    gy - (GY - 1) / 2,
    gz - (GZ - 1) / 2,
  ]
  const inBounds = (x: number, y: number, z: number) =>
    x >= 0 && x < GX && y >= 0 && y < GY && z >= 0 && z < GZ

  const spawnRunner = (): PipeRunner | null => {
    for (let tries = 0; tries < 120; tries++) {
      const x = Math.floor(Math.random() * GX)
      const y = Math.floor(Math.random() * GY)
      const z = Math.floor(Math.random() * GZ)
      if (!occupied.has(gridKey(x, y, z))) {
        occupied.add(gridKey(x, y, z))
        colorCursor = (colorCursor + 1 + Math.floor(Math.random() * 3)) % SSPIPES_COLORS.length
        const color = SSPIPES_COLORS[colorCursor]
        const stripe = candyCaneScene
        const [wx, wy, wz] = toWorld(x, y, z)
        items.push({ kind: 'sph', model: mat4Sphere(wx, wy, wz, BALL_R), color, stripe })
        pipeCount += 1
        return {
          x,
          y,
          z,
          prevDirIdx: -1,
          curDirIdx: Math.floor(Math.random() * 6),
          color,
          stripe,
          activeSeg: null,
          finished: false,
        }
      }
    }
    return null
  }

  const resetScene = () => {
    occupied.clear()
    items.length = 0
    runners = []
    segCount = 0
    pipeCount = 0
    phase = 'growing'
    phaseTimer = 0
    sceneElapsed = 0
    sceneDuration = isMini ? 12 + Math.random() * 4 : 16 + Math.random() * 7
    clearProgress = 0
    dissolveSeed = Math.random() * 200
    colorCursor = Math.floor(Math.random() * SSPIPES_COLORS.length)
    currentJointStyle = JOINT_STYLE_CYCLE[jointCycleIdx % JOINT_STYLE_CYCLE.length]
    jointCycleIdx += 1
    // Occasional candy-cane special scene (1/14 chance, like 1j01/pipes)
    candyCaneScene = sceneIndex > 0 && Math.random() < 1 / 14
    cameraEye = pickCameraEye(isMini, sceneIndex === 0)
    sceneIndex += 1

    // Exact 1j01/pipes simultaneous count: 2 pipes, or 3 with 15% chance on full screen
    const simultaneous = isMini ? 2 : Math.random() < 0.18 ? 3 : 2
    for (let i = 0; i < simultaneous; i++) {
      const r = spawnRunner()
      if (r) runners.push(r)
    }
  }

  const startNextStepFor = (runner: PipeRunner) => {
    const maxSegs = isMini ? 180 : 480
    const maxPipes = isMini ? 10 : 18
    if (segCount >= maxSegs || pipeCount > maxPipes) {
      runner.finished = true
      return
    }

    const valid: number[] = []
    for (let d = 0; d < 6; d++) {
      const [dx, dy, dz] = CARDINALS[d]
      const nx = runner.x + dx
      const ny = runner.y + dy
      const nz = runner.z + dz
      if (inBounds(nx, ny, nz) && !occupied.has(gridKey(nx, ny, nz))) {
        valid.push(d)
      }
    }

    if (valid.length === 0) {
      const [wx, wy, wz] = toWorld(runner.x, runner.y, runner.z)
      if (runner.prevDirIdx >= 0) {
        const [pdx, pdy, pdz] = CARDINALS[runner.prevDirIdx]
        items.push({
          kind: 'cyl',
          model: mat4Cylinder(
            wx - pdx * 0.5,
            wy - pdy * 0.5,
            wz - pdz * 0.5,
            pdx,
            pdy,
            pdz,
            PIPE_R,
            0.5,
          ),
          color: runner.color,
          stripe: runner.stripe,
        })
      }
      items.push({
        kind: 'sph',
        model: mat4Sphere(wx, wy, wz, BALL_R),
        color: runner.color,
        stripe: runner.stripe,
      })

      const replacement = spawnRunner()
      if (replacement) {
        runner.x = replacement.x
        runner.y = replacement.y
        runner.z = replacement.z
        runner.prevDirIdx = replacement.prevDirIdx
        runner.curDirIdx = replacement.curDirIdx
        runner.color = replacement.color
        runner.stripe = replacement.stripe
        runner.activeSeg = null
      } else {
        runner.finished = true
      }
      return
    }

    // 1j01/pipes continuation bias: ~54% straight, ~46% crisp 90-degree turn
    const nextDir =
      runner.prevDirIdx >= 0 && valid.includes(runner.curDirIdx) && Math.random() < 0.54
        ? runner.curDirIdx
        : valid[Math.floor(Math.random() * valid.length)]

    const [wx, wy, wz] = toWorld(runner.x, runner.y, runner.z)
    const [dx, dy, dz] = CARDINALS[nextDir]

    if (runner.prevDirIdx === -1) {
      runner.activeSeg = {
        startX: wx,
        startY: wy,
        startZ: wz,
        dx,
        dy,
        dz,
        fullLen: 0.5,
        curLen: 0,
        color: runner.color,
        stripe: runner.stripe,
      }
    } else if (nextDir === runner.prevDirIdx) {
      runner.activeSeg = {
        startX: wx - dx * 0.5,
        startY: wy - dy * 0.5,
        startZ: wz - dz * 0.5,
        dx,
        dy,
        dz,
        fullLen: 1.0,
        curLen: 0,
        color: runner.color,
        stripe: runner.stripe,
      }
    } else {
      const inDir = CARDINALS[runner.prevDirIdx]
      const outDir = CARDINALS[nextDir]
      const teapotChance = candyCaneScene ? 1 / 18 : 1 / 120
      const ballChance =
        currentJointStyle === 'ball' ? 1 : currentJointStyle === 'mixed' ? 1 / 3 : 0

      if (!isMini && Math.random() < teapotChance) {
        // Famous Utah Teapot Easter Egg joint!
        items.push({
          kind: 'cyl',
          model: mat4Cylinder(
            wx - inDir[0] * 0.5,
            wy - inDir[1] * 0.5,
            wz - inDir[2] * 0.5,
            inDir[0],
            inDir[1],
            inDir[2],
            PIPE_R,
            0.5,
          ),
          color: runner.color,
          stripe: runner.stripe,
        })
        items.push({
          kind: 'teapot',
          model: mat4Teapot(wx, wy, wz, TEAPOT_SIZE),
          color: runner.color,
          stripe: runner.stripe,
        })
        items.push({
          kind: 'cyl',
          model: mat4Cylinder(wx, wy, wz, outDir[0], outDir[1], outDir[2], PIPE_R, 0.5),
          color: runner.color,
          stripe: runner.stripe,
        })
      } else if (Math.random() < ballChance) {
        items.push({
          kind: 'cyl',
          model: mat4Cylinder(
            wx - inDir[0] * 0.5,
            wy - inDir[1] * 0.5,
            wz - inDir[2] * 0.5,
            inDir[0],
            inDir[1],
            inDir[2],
            PIPE_R,
            0.5,
          ),
          color: runner.color,
          stripe: runner.stripe,
        })
        items.push({
          kind: 'sph',
          model: mat4Sphere(wx, wy, wz, BALL_R),
          color: runner.color,
          stripe: runner.stripe,
        })
        items.push({
          kind: 'cyl',
          model: mat4Cylinder(wx, wy, wz, outDir[0], outDir[1], outDir[2], PIPE_R, 0.5),
          color: runner.color,
          stripe: runner.stripe,
        })
      } else {
        items.push({
          kind: 'elbow',
          model: mat4Elbow(wx, wy, wz, inDir, outDir),
          color: runner.color,
          stripe: runner.stripe,
        })
      }

      runner.x += dx
      runner.y += dy
      runner.z += dz
      occupied.add(gridKey(runner.x, runner.y, runner.z))
      runner.prevDirIdx = nextDir
      runner.curDirIdx = nextDir
      segCount += 1
      return
    }

    runner.x += dx
    runner.y += dy
    runner.z += dz
    occupied.add(gridKey(runner.x, runner.y, runner.z))
    runner.prevDirIdx = nextDir
    runner.curDirIdx = nextDir
    segCount += 1
  }

  resetScene()

  const bindAndDraw = (
    mesh: MeshData,
    model: Float32Array,
    color: readonly [number, number, number],
    stripe: boolean,
  ) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf)
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0)

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normBuf)
    gl.enableVertexAttribArray(aNorm)
    gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 0, 0)

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvBuf)
    gl.enableVertexAttribArray(aUv)
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0)

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf)
    gl.uniformMatrix4fv(uModel, false, model)
    gl.uniformMatrix3fv(uNormalMat, false, normalMatFromModel(model))
    gl.uniform3f(uColor, color[0], color[1], color[2])
    gl.uniform1f(uStripe, stripe ? 1.0 : 0.0)
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0)
  }

  let running = true
  let raf = 0
  let lastTs = performance.now()
  const growSpeed = isMini ? 15 : 22

  const render = (now: number) => {
    if (!running) return
    const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000))
    lastTs = now

    if (phase === 'hold') {
      phaseTimer -= dt
      if (phaseTimer <= 0) {
        phase = 'clearing'
        clearProgress = 0
        // Signature 1j01/pipes random 20x20px square dissolve (every reset!)
        clearMode = 1
      }
    } else if (phase === 'clearing') {
      // Smooth ~1.8s random-block dissolve just like 1j01/pipes dissolve(2, reset)
      clearProgress = Math.min(1, clearProgress + dt * 0.56)
      if (clearProgress >= 1) {
        resetScene()
      }
    } else {
      sceneElapsed += dt
      for (const runner of runners) {
        if (runner.finished) continue
        let budget = dt * growSpeed
        let guard = 0
        while (budget > 0 && guard < 6) {
          guard++
          if (!runner.activeSeg) {
            startNextStepFor(runner)
            if (runner.finished) break
            if (!runner.activeSeg) {
              budget -= 0.42
              continue
            }
          }
          const seg = runner.activeSeg
          const need = seg.fullLen - seg.curLen
          if (budget >= need) {
            items.push({
              kind: 'cyl',
              model: mat4Cylinder(
                seg.startX,
                seg.startY,
                seg.startZ,
                seg.dx,
                seg.dy,
                seg.dz,
                PIPE_R,
                seg.fullLen,
              ),
              color: seg.color,
              stripe: seg.stripe,
            })
            runner.activeSeg = null
            budget -= need
          } else {
            seg.curLen += budget
            budget = 0
          }
        }
      }

      if (sceneElapsed >= sceneDuration || runners.length === 0 || runners.every((r) => r.finished)) {
        phase = 'hold'
        phaseTimer = 0.75
      }
    }

    const w = canvas.width
    const h = canvas.height
    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    gl.disable(gl.CULL_FACE)
    gl.useProgram(prog)

    const proj = mat4Perspective((45 * Math.PI) / 180, Math.max(0.2, w / Math.max(1, h)), 0.4, 120)
    const view = mat4LookAt(cameraEye, [0, 0, 0], [0, 1, 0])

    gl.uniformMatrix4fv(uProj, false, proj)
    gl.uniformMatrix4fv(uView, false, view)
    gl.uniform3f(uCamPos, cameraEye[0], cameraEye[1], cameraEye[2])
    gl.uniform2f(uResolution, w, h)
    gl.uniform1i(uClearMode, phase === 'clearing' ? clearMode : 0)
    gl.uniform1f(uClearProgress, phase === 'clearing' ? clearProgress : 0.0)
    gl.uniform1f(uDissolveBlock, isMini ? 6.0 : 20.0)
    gl.uniform1f(uDissolveSeed, dissolveSeed)

    for (const item of items) {
      if (item.kind === 'cyl') {
        bindAndDraw(cylMesh, item.model, item.color, item.stripe)
      } else if (item.kind === 'sph') {
        bindAndDraw(sphMesh, item.model, item.color, item.stripe)
      } else if (item.kind === 'teapot') {
        bindAndDraw(teapotMesh, item.model, item.color, item.stripe)
      } else {
        bindAndDraw(elbowMesh, item.model, item.color, item.stripe)
      }
    }

    for (const runner of runners) {
      const seg = runner.activeSeg
      if (seg && seg.curLen > 0.01) {
        bindAndDraw(
          cylMesh,
          mat4Cylinder(
            seg.startX,
            seg.startY,
            seg.startZ,
            seg.dx,
            seg.dy,
            seg.dz,
            PIPE_R,
            seg.curLen,
          ),
          seg.color,
          seg.stripe,
        )
        const tx = seg.startX + seg.dx * seg.curLen
        const ty = seg.startY + seg.dy * seg.curLen
        const tz = seg.startZ + seg.dz * seg.curLen
        bindAndDraw(sphMesh, mat4Sphere(tx, ty, tz, PIPE_R), seg.color, seg.stripe)
      }
    }

    raf = requestAnimationFrame(render)
  }

  raf = requestAnimationFrame(render)

  return () => {
    running = false
    cancelAnimationFrame(raf)
    for (const m of [cylMesh, sphMesh, elbowMesh, teapotMesh]) {
      gl.deleteBuffer(m.posBuf)
      gl.deleteBuffer(m.normBuf)
      gl.deleteBuffer(m.uvBuf)
      gl.deleteBuffer(m.idxBuf)
    }
    gl.deleteProgram(prog)
  }
}
