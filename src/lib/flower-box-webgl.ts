/**
 * Authentic Windows 95/98 3D FlowerBox screensaver (SSFLWBOX.SCR / 98.js.org).
 * Pure WebGL1 — zero external dependencies:
 * - Exact SSFLWBOX / 98.js.org radial-unit-sphere morphing:
 *   mix(pos, normalize(pos) * R_inscribed, morph) with triangle-wave morph in [-1.0, +5.0]
 *   so Cube corners invert cleanly through the origin into 6 interlocking blooming petals!
 * - Classic pure OpenGL CMY + RGB face materials (Cyan, Magenta, Yellow, Blue, Red, Green)
 * - Camera-space headlight Blinn-Phong shading (ambient 0.2, diffuse 0.9, specular 0.5, shininess 30)
 * - All 5 classic geometries: Cube (default), Tetrahedron, Pyramids, Cylinder, Spring (+ Auto Cycle)
 * - 3 coloring modes: Per Side, Checkerboard (crisp fragment UV), Color Cycling
 * - Continuous 3-axis tumble and frustum-clamped screen-edge bouncing
 */

export type FlowerBoxShape = 'cube' | 'tetrahedron' | 'pyramids' | 'cylinder' | 'spring' | 'cycle'
export type FlowerBoxColoring = 'per-side' | 'checkerboard' | 'solid-cycle'

export type FlowerBoxSettings = {
  shape: FlowerBoxShape
  coloring: FlowerBoxColoring
  spin: boolean
  bloom: boolean
}

const STORAGE_KEY = 'w95.flowerbox.v1'

export const DEFAULT_FLOWERBOX_SETTINGS: FlowerBoxSettings = {
  shape: 'cube',
  coloring: 'per-side',
  spin: true,
  bloom: true,
}

const VALID_SHAPES = new Set<FlowerBoxShape>([
  'cube',
  'tetrahedron',
  'pyramids',
  'cylinder',
  'spring',
  'cycle',
])

const VALID_COLORINGS = new Set<FlowerBoxColoring>(['per-side', 'checkerboard', 'solid-cycle'])

export function loadFlowerBoxSettings(): FlowerBoxSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_FLOWERBOX_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<FlowerBoxSettings>
    return {
      shape:
        parsed.shape && VALID_SHAPES.has(parsed.shape)
          ? parsed.shape
          : DEFAULT_FLOWERBOX_SETTINGS.shape,
      coloring:
        parsed.coloring && VALID_COLORINGS.has(parsed.coloring)
          ? parsed.coloring
          : DEFAULT_FLOWERBOX_SETTINGS.coloring,
      spin: typeof parsed.spin === 'boolean' ? parsed.spin : DEFAULT_FLOWERBOX_SETTINGS.spin,
      bloom: typeof parsed.bloom === 'boolean' ? parsed.bloom : DEFAULT_FLOWERBOX_SETTINGS.bloom,
    }
  } catch {
    return { ...DEFAULT_FLOWERBOX_SETTINGS }
  }
}

export function saveFlowerBoxSettings(settings: FlowerBoxSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // ignore storage quota errors
  }
}

/* ============================================================================
 * WebGL1 Shaders (Authentic 98.js.org / OpenGL Eye-Space Headlight Shading)
 * ========================================================================== */

const VERT_SRC = `
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec3 aColor;
attribute vec3 aColorAlt;
attribute vec2 aUv;

uniform mat4 uProj;
uniform mat4 uModelView;
uniform mat3 uNormalMat;

varying vec3 vNormal;
varying vec3 vViewPos;
varying vec3 vColor;
varying vec3 vColorAlt;
varying vec2 vUv;

void main() {
  vec4 vp = uModelView * vec4(aPos, 1.0);
  vViewPos = vp.xyz;
  vNormal = normalize(uNormalMat * aNorm);
  vColor = aColor;
  vColorAlt = aColorAlt;
  vUv = aUv;
  gl_Position = uProj * vp;
}
`

const FRAG_SRC = `
precision mediump float;

uniform vec3 uSolidColor;
uniform int uColorMode;
uniform float uFade;

varying vec3 vNormal;
varying vec3 vViewPos;
varying vec3 vColor;
varying vec3 vColorAlt;
varying vec2 vUv;

void main() {
  // Two-sided OpenGL lighting so inverted flower petals & hollow shapes light cleanly
  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) {
    N = -N;
  }

  // Exact 98.js.org / OpenGL eye-space headlight at viewer origin (0, 0, 0)
  vec3 E = normalize(-vViewPos);
  vec3 L = normalize(vec3(0.0, 0.15, 0.0) - vViewPos);
  vec3 H = normalize(L + E);

  vec3 baseCol = vColor;
  if (uColorMode == 1) {
    float checker = mod(floor(vUv.x) + floor(vUv.y), 2.0);
    baseCol = mix(vColor, vColorAlt, checker);
  } else if (uColorMode == 2) {
    baseCol = uSolidColor;
  }

  // Classic OpenGL material products matching 98.js.org FlowerBox:
  // ambient = 0.2, diffuse = 0.9, specular = 0.5, shininess = 30
  vec3 ambient = baseCol * 0.20;
  float Kd = max(dot(L, N), 0.0);
  vec3 diffuse = baseCol * (0.90 * Kd);
  float Ks = pow(max(dot(N, H), 0.0), 30.0);
  vec3 specular = vec3(0.50 * Ks);

  vec3 lit = min(ambient + diffuse + specular, vec3(1.0));
  gl_FragColor = vec4(lit * uFade, 1.0);
}
`

/* ============================================================================
 * Minimal Matrix Math (column-major Float32Array)
 * ========================================================================== */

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

function mat4ModelView(
  tx: number,
  ty: number,
  tz: number,
  rx: number,
  ry: number,
  rz: number,
  scale: number,
): Float32Array {
  const cx = Math.cos(rx)
  const sx = Math.sin(rx)
  const cy = Math.cos(ry)
  const sy = Math.sin(ry)
  const cz = Math.cos(rz)
  const sz = Math.sin(rz)

  // R = Rz * Ry * Rx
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
    r00 * scale,
    r10 * scale,
    r20 * scale,
    0,
    r01 * scale,
    r11 * scale,
    r21 * scale,
    0,
    r02 * scale,
    r12 * scale,
    r22 * scale,
    0,
    tx,
    ty,
    tz,
    1,
  ])
}

function mat3NormalFromModelView(mv: Float32Array, invScale: number): Float32Array {
  return new Float32Array([
    mv[0] * invScale,
    mv[1] * invScale,
    mv[2] * invScale,
    mv[4] * invScale,
    mv[5] * invScale,
    mv[6] * invScale,
    mv[8] * invScale,
    mv[9] * invScale,
    mv[10] * invScale,
  ])
}

/* ============================================================================
 * Classic 98.js.org / OpenGL Pure Primary & Secondary Materials
 * ========================================================================== */

type RGB = [number, number, number]

// Exact 98.js.org face order: front=cyan, back=yellow, right=blue, left=magenta, top=red, bottom=green
const CUBE_FACE_COLORS: readonly RGB[] = [
  [0.0, 1.0, 1.0], // +Z Front: Cyan
  [1.0, 1.0, 0.0], // -Z Back: Yellow
  [0.0, 0.0, 1.0], // +X Right: Blue
  [1.0, 0.0, 1.0], // -X Left: Magenta
  [1.0, 0.0, 0.0], // +Y Top: Red
  [0.0, 1.0, 0.0], // -Y Bottom: Green
  [1.0, 0.5, 0.0], // Extra face 7: Orange (Pyramids)
  [0.6, 0.2, 1.0], // Extra face 8: Purple (Pyramids)
]

const CHECKER_ALT_COLORS: readonly RGB[] = [
  [1.0, 0.0, 1.0],
  [0.0, 0.0, 1.0],
  [1.0, 1.0, 0.0],
  [0.0, 1.0, 1.0],
  [0.0, 1.0, 0.0],
  [1.0, 0.0, 0.0],
  [0.0, 1.0, 1.0],
  [1.0, 1.0, 0.0],
]

function hsvToRgb(h: number, s: number, v: number): RGB {
  const hh = ((h % 360) + 360) % 360
  const c = v * s
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1))
  const m = v - c
  let r = 0
  let g = 0
  let b = 0
  if (hh < 60) {
    r = c
    g = x
  } else if (hh < 120) {
    r = x
    g = c
  } else if (hh < 180) {
    g = c
    b = x
  } else if (hh < 240) {
    g = x
    b = c
  } else if (hh < 300) {
    r = x
    b = c
  } else {
    r = c
    b = x
  }
  return [r + m, g + m, b + m]
}

/* ============================================================================
 * Morphable Geometry Builders (Authentic Inside-Out FlowerBox Bloom)
 * ========================================================================== */

type ConcreteShape = Exclude<FlowerBoxShape, 'cycle'>

type MorphGeometry = {
  basePos: Float32Array
  /** Radial displacement vector (normalize(P_base) * R_inscribed - P_base) */
  morphDelta: Float32Array
  curPos: Float32Array
  curNorm: Float32Array
  sideColors: Float32Array
  altColors: Float32Array
  uvs: Float32Array
  indices: Uint16Array
  vertexCount: number
  minSf: number
  maxSf: number
  /** Typical visual bounding radius for screen-edge bounce clamping */
  boundRadius: number
}

function finalizeGeometry(
  baseList: number[],
  sideColorList: number[],
  altColorList: number[],
  uvList: number[],
  indexList: number[],
  sphereRadius: number,
  minSf: number,
  maxSf: number,
): MorphGeometry {
  const vertexCount = baseList.length / 3
  const basePos = new Float32Array(baseList)
  const morphDelta = new Float32Array(baseList.length)
  const curPos = new Float32Array(baseList.length)
  const curNorm = new Float32Array(baseList.length)

  let maxRad = 0
  for (let i = 0; i < vertexCount; i++) {
    const ix = i * 3
    const x = basePos[ix]
    const y = basePos[ix + 1]
    const z = basePos[ix + 2]
    const len = Math.hypot(x, y, z) || 1
    const dx = (x / len) * sphereRadius - x
    const dy = (y / len) * sphereRadius - y
    const dz = (z / len) * sphereRadius - z
    morphDelta[ix] = dx
    morphDelta[ix + 1] = dy
    morphDelta[ix + 2] = dz

    const rMin = Math.hypot(x + minSf * dx, y + minSf * dy, z + minSf * dz)
    const rMax = Math.hypot(x + maxSf * dx, y + maxSf * dy, z + maxSf * dz)
    if (rMin > maxRad) maxRad = rMin
    if (rMax > maxRad) maxRad = rMax
  }

  return {
    basePos,
    morphDelta,
    curPos,
    curNorm,
    sideColors: new Float32Array(sideColorList),
    altColors: new Float32Array(altColorList),
    uvs: new Float32Array(uvList),
    indices: new Uint16Array(indexList),
    vertexCount,
    minSf,
    maxSf,
    boundRadius: maxRad,
  }
}

/**
 * 1. Cube — Exact 98.js.org / SSFLWBOX formula:
 *    [-1, 1]^3 morphed toward unit sphere (R = 1.0) with sf in [-1.0, +5.0].
 *    At sf=0: Cube, sf=1: Sphere, sf=2.37: corners pinch to center,
 *    sf=5.0: corners invert through center into 6 interlocking sculptural flower petals!
 */
function buildCubeGeometry(subdiv: number): MorphGeometry {
  const base: number[] = []
  const sideCols: number[] = []
  const altCols: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const faces: Array<{ origin: RGB; uAxis: RGB; vAxis: RGB }> = [
    { origin: [-1, -1, 1], uAxis: [2, 0, 0], vAxis: [0, 2, 0] }, // +Z Front (Cyan)
    { origin: [1, -1, -1], uAxis: [-2, 0, 0], vAxis: [0, 2, 0] }, // -Z Back (Yellow)
    { origin: [1, -1, 1], uAxis: [0, 0, -2], vAxis: [0, 2, 0] }, // +X Right (Blue)
    { origin: [-1, -1, -1], uAxis: [0, 0, 2], vAxis: [0, 2, 0] }, // -X Left (Magenta)
    { origin: [-1, 1, 1], uAxis: [2, 0, 0], vAxis: [0, 0, -2] }, // +Y Top (Red)
    { origin: [-1, -1, -1], uAxis: [2, 0, 0], vAxis: [0, 0, 2] }, // -Y Bottom (Green)
  ]

  const checkerFreq = 4

  for (let f = 0; f < faces.length; f++) {
    const face = faces[f]
    const sc = CUBE_FACE_COLORS[f % CUBE_FACE_COLORS.length]
    const ac = CHECKER_ALT_COLORS[f % CHECKER_ALT_COLORS.length]
    const startVert = base.length / 3
    const rowLen = subdiv + 1

    for (let j = 0; j <= subdiv; j++) {
      const v = j / subdiv
      for (let i = 0; i <= subdiv; i++) {
        const u = i / subdiv
        const x = face.origin[0] + face.uAxis[0] * u + face.vAxis[0] * v
        const y = face.origin[1] + face.uAxis[1] * u + face.vAxis[1] * v
        const z = face.origin[2] + face.uAxis[2] * u + face.vAxis[2] * v
        base.push(x, y, z)
        sideCols.push(sc[0], sc[1], sc[2])
        altCols.push(ac[0], ac[1], ac[2])
        uvs.push(u * checkerFreq, v * checkerFreq)
      }
    }

    for (let j = 0; j < subdiv; j++) {
      for (let i = 0; i < subdiv; i++) {
        const a = startVert + j * rowLen + i
        const b = a + 1
        const c = a + rowLen
        const d = c + 1
        indices.push(a, b, d, a, d, c)
      }
    }
  }

  return finalizeGeometry(base, sideCols, altCols, uvs, indices, 1.0, -1.0, 5.0)
}

function addTriangularFace(
  v0: RGB,
  v1: RGB,
  v2: RGB,
  subdiv: number,
  sideColor: RGB,
  altColor: RGB,
  base: number[],
  sideCols: number[],
  altCols: number[],
  uvs: number[],
  indices: number[],
): void {
  const rowOffsets: number[] = []
  const checkerBands = 4

  for (let row = 0; row <= subdiv; row++) {
    rowOffsets.push(base.length / 3)
    const cols = subdiv - row
    for (let col = 0; col <= cols; col++) {
      const b1 = col / subdiv
      const b2 = row / subdiv
      const b0 = 1 - b1 - b2
      const x = v0[0] * b0 + v1[0] * b1 + v2[0] * b2
      const y = v0[1] * b0 + v1[1] * b1 + v2[1] * b2
      const z = v0[2] * b0 + v1[2] * b1 + v2[2] * b2
      base.push(x, y, z)
      sideCols.push(sideColor[0], sideColor[1], sideColor[2])
      altCols.push(altColor[0], altColor[1], altColor[2])
      uvs.push(b1 * checkerBands, b2 * checkerBands)
    }
  }

  for (let row = 0; row < subdiv; row++) {
    const cols = subdiv - row
    const r0 = rowOffsets[row]
    const r1 = rowOffsets[row + 1]
    for (let col = 0; col < cols; col++) {
      const a = r0 + col
      const b = r0 + col + 1
      const c = r1 + col
      indices.push(a, b, c)
      if (col < cols - 1) {
        const d = r1 + col + 1
        indices.push(b, d, c)
      }
    }
  }
}

/**
 * 2. Tetrahedron — Inscribed sphere inversion producing 4 giant crossing petals
 */
function buildTetrahedronGeometry(subdiv: number): MorphGeometry {
  const base: number[] = []
  const sideCols: number[] = []
  const altCols: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  // Vertex radius = 1.90, face center radius = 1.90 / 3 = 0.633
  const s = 1.1
  const verts: RGB[] = [
    [s, s, s],
    [s, -s, -s],
    [-s, s, -s],
    [-s, -s, s],
  ]

  const faces: [number, number, number][] = [
    [0, 2, 1],
    [0, 1, 3],
    [0, 3, 2],
    [1, 2, 3],
  ]

  for (let f = 0; f < faces.length; f++) {
    const [i0, i1, i2] = faces[f]
    addTriangularFace(
      verts[i0],
      verts[i1],
      verts[i2],
      subdiv,
      CUBE_FACE_COLORS[f % CUBE_FACE_COLORS.length],
      CHECKER_ALT_COLORS[f % CHECKER_ALT_COLORS.length],
      base,
      sideCols,
      altCols,
      uvs,
      indices,
    )
  }

  return finalizeGeometry(base, sideCols, altCols, uvs, indices, 0.72, -0.5, 2.75)
}

/**
 * 3. Pyramids — 8-face square bipyramid (Octahedron) inverting into an 8-petal flower
 */
function buildPyramidsGeometry(subdiv: number): MorphGeometry {
  const base: number[] = []
  const sideCols: number[] = []
  const altCols: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  // Vertex radius = 1.60, face center radius = 1.60 / sqrt(3) = 0.924
  const a = 1.6
  const top: RGB = [0, a, 0]
  const bot: RGB = [0, -a, 0]
  const px: RGB = [a, 0, 0]
  const nx: RGB = [-a, 0, 0]
  const pz: RGB = [0, 0, a]
  const nz: RGB = [0, 0, -a]

  const faces: [RGB, RGB, RGB][] = [
    [top, pz, px],
    [top, px, nz],
    [top, nz, nx],
    [top, nx, pz],
    [bot, px, pz],
    [bot, nz, px],
    [bot, nx, nz],
    [bot, pz, nx],
  ]

  for (let f = 0; f < faces.length; f++) {
    const [v0, v1, v2] = faces[f]
    addTriangularFace(
      v0,
      v1,
      v2,
      subdiv,
      CUBE_FACE_COLORS[f % CUBE_FACE_COLORS.length],
      CHECKER_ALT_COLORS[f % CHECKER_ALT_COLORS.length],
      base,
      sideCols,
      altCols,
      uvs,
      indices,
    )
  }

  return finalizeGeometry(base, sideCols, altCols, uvs, indices, 0.924, -0.85, 4.1)
}

/**
 * 4. Cylinder — Hollow open cylinder inverting into a flat circular disc with protruding horns
 */
function buildCylinderGeometry(radialSegs: number, heightSegs: number): MorphGeometry {
  const base: number[] = []
  const sideCols: number[] = []
  const altCols: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const radius = 1.0
  const halfH = 1.15
  const panels = 6
  const segsPerPanel = Math.max(4, Math.round(radialSegs / panels))

  for (let p = 0; p < panels; p++) {
    const startAngle = (p / panels) * Math.PI * 2
    const endAngle = ((p + 1) / panels) * Math.PI * 2
    const sc = CUBE_FACE_COLORS[p % CUBE_FACE_COLORS.length]
    const ac = CHECKER_ALT_COLORS[p % CHECKER_ALT_COLORS.length]
    const startVert = base.length / 3
    const rowLen = segsPerPanel + 1

    for (let j = 0; j <= heightSegs; j++) {
      const v = j / heightSegs
      const y = (v * 2 - 1) * halfH
      for (let i = 0; i <= segsPerPanel; i++) {
        const u = i / segsPerPanel
        const theta = startAngle + (endAngle - startAngle) * u
        const x = Math.cos(theta) * radius
        const z = Math.sin(theta) * radius
        base.push(x, y, z)
        sideCols.push(sc[0], sc[1], sc[2])
        altCols.push(ac[0], ac[1], ac[2])
        uvs.push(u * 2, v * 6)
      }
    }

    for (let j = 0; j < heightSegs; j++) {
      for (let i = 0; i < segsPerPanel; i++) {
        const a = startVert + j * rowLen + i
        const b = a + 1
        const c = a + rowLen
        const d = c + 1
        indices.push(a, c, d, a, d, b)
      }
    }
  }

  return finalizeGeometry(base, sideCols, altCols, uvs, indices, 1.0, -0.95, 4.4)
}

/**
 * 5. Spring — Coiled 3D helical tube morphing into an inverted ribbon band
 */
function buildSpringGeometry(uSegs: number, vSegs: number): MorphGeometry {
  const base: number[] = []
  const sideCols: number[] = []
  const altCols: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const turns = 3.25
  const majorR = 0.96
  const tubeR = 0.23
  const halfH = 1.12
  const rowLen = vSegs + 1

  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs
    const theta = u * turns * Math.PI * 2
    const cy = (u * 2 - 1) * halfH
    const cx = Math.cos(theta) * majorR
    const cz = Math.sin(theta) * majorR

    const tx = -Math.sin(theta) * majorR * turns * Math.PI * 2
    const ty = 2 * halfH
    const tz = Math.cos(theta) * majorR * turns * Math.PI * 2
    const tLen = Math.hypot(tx, ty, tz) || 1
    const tnx = tx / tLen
    const tny = ty / tLen
    const tnz = tz / tLen

    const rx = Math.cos(theta)
    const ry = 0
    const rz = Math.sin(theta)

    const bx = tny * rz - tnz * ry
    const by = tnz * rx - tnx * rz
    const bz = tnx * ry - tny * rx
    const bLen = Math.hypot(bx, by, bz) || 1
    const bnx = bx / bLen
    const bny = by / bLen
    const bnz = bz / bLen

    const bandIdx = Math.floor(u * 6) % CUBE_FACE_COLORS.length
    const sc = CUBE_FACE_COLORS[bandIdx]
    const ac = CHECKER_ALT_COLORS[bandIdx % CHECKER_ALT_COLORS.length]

    for (let j = 0; j <= vSegs; j++) {
      const v = j / vSegs
      const phi = v * Math.PI * 2
      const cp = Math.cos(phi)
      const sp = Math.sin(phi)
      const x = cx + (rx * cp + bnx * sp) * tubeR
      const y = cy + (ry * cp + bny * sp) * tubeR
      const z = cz + (rz * cp + bnz * sp) * tubeR
      base.push(x, y, z)
      sideCols.push(sc[0], sc[1], sc[2])
      altCols.push(ac[0], ac[1], ac[2])
      uvs.push(u * 20, v * 4)
    }
  }

  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * rowLen + j
      const b = a + 1
      const c = a + rowLen
      const d = c + 1
      indices.push(a, c, d, a, d, b)
    }
  }

  return finalizeGeometry(base, sideCols, altCols, uvs, indices, 0.96, -0.7, 2.9)
}

function buildShapeGeometry(shape: ConcreteShape, isMini: boolean): MorphGeometry {
  switch (shape) {
    case 'cube':
      return buildCubeGeometry(isMini ? 10 : 16)
    case 'tetrahedron':
      return buildTetrahedronGeometry(isMini ? 10 : 16)
    case 'pyramids':
      return buildPyramidsGeometry(isMini ? 10 : 14)
    case 'cylinder':
      return buildCylinderGeometry(isMini ? 24 : 36, isMini ? 12 : 16)
    case 'spring':
      return buildSpringGeometry(isMini ? 56 : 84, isMini ? 8 : 12)
  }
}

/**
 * Recompute morphed vertex positions + smooth per-side area-weighted normals each frame
 */
function updateMorphedGeometry(geom: MorphGeometry, sf: number): void {
  const { basePos, morphDelta, curPos, curNorm, indices, vertexCount } = geom

  for (let i = 0; i < vertexCount * 3; i++) {
    curPos[i] = basePos[i] + sf * morphDelta[i]
    curNorm[i] = 0
  }

  for (let i = 0; i < indices.length; i += 3) {
    const i0 = indices[i] * 3
    const i1 = indices[i + 1] * 3
    const i2 = indices[i + 2] * 3

    const ax = curPos[i0]
    const ay = curPos[i0 + 1]
    const az = curPos[i0 + 2]

    const e1x = curPos[i1] - ax
    const e1y = curPos[i1 + 1] - ay
    const e1z = curPos[i1 + 2] - az

    const e2x = curPos[i2] - ax
    const e2y = curPos[i2 + 1] - ay
    const e2z = curPos[i2 + 2] - az

    const nx = e1y * e2z - e1z * e2y
    const ny = e1z * e2x - e1x * e2z
    const nz = e1x * e2y - e1y * e2x

    curNorm[i0] += nx
    curNorm[i0 + 1] += ny
    curNorm[i0 + 2] += nz

    curNorm[i1] += nx
    curNorm[i1 + 1] += ny
    curNorm[i1 + 2] += nz

    curNorm[i2] += nx
    curNorm[i2 + 1] += ny
    curNorm[i2 + 2] += nz
  }

  for (let i = 0; i < vertexCount; i++) {
    const ix = i * 3
    const nx = curNorm[ix]
    const ny = curNorm[ix + 1]
    const nz = curNorm[ix + 2]
    const len = Math.hypot(nx, ny, nz) || 1
    curNorm[ix] = nx / len
    curNorm[ix + 1] = ny / len
    curNorm[ix + 2] = nz / len
  }
}

/* ============================================================================
 * WebGL Program Setup & Main Render Loop
 * ========================================================================== */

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

const SHAPE_CYCLE_ORDER: readonly ConcreteShape[] = [
  'cube',
  'pyramids',
  'tetrahedron',
  'cylinder',
  'spring',
]

export function runFlowerBoxWebGL(
  canvas: HTMLCanvasElement,
  isMini: boolean,
  settingsOverride?: FlowerBoxSettings,
): () => void {
  const gl = canvas.getContext('webgl', {
    antialias: true,
    alpha: false,
    depth: true,
    preserveDrawingBuffer: false,
  })
  if (!gl) return () => {}

  const prog = createProgram(gl)
  if (!prog) return () => {}

  const settings = settingsOverride ?? loadFlowerBoxSettings()

  const locPos = gl.getAttribLocation(prog, 'aPos')
  const locNorm = gl.getAttribLocation(prog, 'aNorm')
  const locColor = gl.getAttribLocation(prog, 'aColor')
  const locColorAlt = gl.getAttribLocation(prog, 'aColorAlt')
  const locUv = gl.getAttribLocation(prog, 'aUv')

  const uProj = gl.getUniformLocation(prog, 'uProj')
  const uModelView = gl.getUniformLocation(prog, 'uModelView')
  const uNormalMat = gl.getUniformLocation(prog, 'uNormalMat')
  const uSolidColor = gl.getUniformLocation(prog, 'uSolidColor')
  const uColorMode = gl.getUniformLocation(prog, 'uColorMode')
  const uFade = gl.getUniformLocation(prog, 'uFade')

  const posBuf = gl.createBuffer()
  const normBuf = gl.createBuffer()
  const colorBuf = gl.createBuffer()
  const colorAltBuf = gl.createBuffer()
  const uvBuf = gl.createBuffer()
  const idxBuf = gl.createBuffer()
  if (!posBuf || !normBuf || !colorBuf || !colorAltBuf || !uvBuf || !idxBuf) {
    gl.deleteProgram(prog)
    return () => {}
  }

  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LEQUAL)
  gl.disable(gl.CULL_FACE)
  gl.clearColor(0, 0, 0, 1)

  let cycleIndex = 0
  const getActiveShape = (): ConcreteShape =>
    settings.shape === 'cycle'
      ? SHAPE_CYCLE_ORDER[cycleIndex % SHAPE_CYCLE_ORDER.length]
      : settings.shape

  let geom = buildShapeGeometry(getActiveShape(), isMini)

  const uploadStaticBuffers = (g: MorphGeometry) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuf)
    gl.bufferData(gl.ARRAY_BUFFER, g.sideColors, gl.STATIC_DRAW)

    gl.bindBuffer(gl.ARRAY_BUFFER, colorAltBuf)
    gl.bufferData(gl.ARRAY_BUFFER, g.altColors, gl.STATIC_DRAW)

    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf)
    gl.bufferData(gl.ARRAY_BUFFER, g.uvs, gl.STATIC_DRAW)

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.indices, gl.STATIC_DRAW)
  }

  uploadStaticBuffers(geom)

  // Match 98.js.org FlowerBox timing: full triangle-wave cycle every 12.5s
  // Starting at phase = 0.0833 (right at sf = 0, flat cube blooming smoothly into sphere -> flower!)
  let cyclePhase = 0.0833
  let rotX = 0.35
  let rotY = 0.65
  let rotZ = 0.45
  let solidHue = 190

  // Camera & scale matched to 98.js.org (eye z=5, fov=60deg, sz=0.52)
  const camZ = isMini ? 4.4 : 5.2
  const fovRad = (60 * Math.PI) / 180
  const objScale = isMini ? 0.56 : 0.54

  let posX = 0
  let posY = 0
  let velX = isMini ? -0.34 : -0.46
  let velY = isMini ? 0.28 : 0.42

  // Auto-cycle fade transition (only active when settings.shape === 'cycle')
  let shapeTimer = 0
  const SHAPE_CYCLE_SECONDS = 15
  let fadeState: 'in' | 'steady' | 'out' = 'steady'
  let fadeAlpha = 1

  let running = true
  let raf = 0
  let lastTs = performance.now()

  const tick = (now: number) => {
    if (!running) return
    const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000))
    lastTs = now

    const w = Math.max(1, canvas.width)
    const h = Math.max(1, canvas.height)
    const aspect = w / h

    if (fadeState === 'in') {
      fadeAlpha = Math.min(1, fadeAlpha + dt * 2.5)
      if (fadeAlpha >= 1) fadeState = 'steady'
    } else if (fadeState === 'steady' && settings.shape === 'cycle') {
      shapeTimer += dt
      if (shapeTimer >= SHAPE_CYCLE_SECONDS) {
        shapeTimer = 0
        fadeState = 'out'
      }
    } else if (fadeState === 'out') {
      fadeAlpha = Math.max(0, fadeAlpha - dt * 2.5)
      if (fadeAlpha <= 0) {
        cycleIndex = (cycleIndex + 1) % SHAPE_CYCLE_ORDER.length
        geom = buildShapeGeometry(getActiveShape(), isMini)
        uploadStaticBuffers(geom)
        cyclePhase = 0.0833
        fadeState = 'in'
      }
    }

    // 1. Exact 98.js.org triangle-wave bloom cycle:
    //    phase in [0, 1) -> tri = 1 - |2 * phase - 1| in [0, 1]
    //    At phase=0: minSf (-1.0 star), phase=0.5: maxSf (+5.0 full inside-out blooming flower!)
    let sf = 0
    if (settings.bloom) {
      cyclePhase = (cyclePhase + dt / 12.5) % 1
      const tri = 1 - Math.abs(2 * cyclePhase - 1)
      sf = geom.minSf + (geom.maxSf - geom.minSf) * tri
    }

    updateMorphedGeometry(geom, sf)

    // 2. Continuous 3D tumbling matched to 98.js.org (~53 deg/sec)
    if (settings.spin) {
      rotY += dt * 0.92
      rotZ += dt * 0.92
      rotX += dt * 0.24
    }

    // 3. Color cycling hue
    solidHue = (solidHue + dt * 36) % 360

    // 4. Frustum-clamped bouncing across viewport
    const halfH = Math.tan(fovRad * 0.5) * camZ
    const halfW = halfH * aspect
    const radius = geom.boundRadius * objScale * 0.78
    const maxX = Math.max(0, halfW - radius)
    const maxY = Math.max(0, halfH - radius)

    posX += velX * dt
    posY += velY * dt

    if (posX > maxX) {
      posX = maxX
      velX = -Math.abs(velX)
    } else if (posX < -maxX) {
      posX = -maxX
      velX = Math.abs(velX)
    }
    if (posY > maxY) {
      posY = maxY
      velY = -Math.abs(velY)
    } else if (posY < -maxY) {
      posY = -maxY
      velY = Math.abs(velY)
    }

    // 5. Render frame
    gl.viewport(0, 0, w, h)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.useProgram(prog)

    const proj = mat4Perspective(fovRad, aspect, 0.1, 30)
    const mv = mat4ModelView(posX, posY, -camZ, rotX, rotY, rotZ, objScale)
    const normMat = mat3NormalFromModelView(mv, 1 / objScale)

    gl.uniformMatrix4fv(uProj, false, proj)
    gl.uniformMatrix4fv(uModelView, false, mv)
    gl.uniformMatrix3fv(uNormalMat, false, normMat)

    const colorMode =
      settings.coloring === 'checkerboard' ? 1 : settings.coloring === 'solid-cycle' ? 2 : 0
    const [sr, sg, sb] = hsvToRgb(solidHue, 0.9, 1.0)
    gl.uniform3f(uSolidColor, sr, sg, sb)
    gl.uniform1i(uColorMode, colorMode)
    gl.uniform1f(uFade, fadeAlpha)

    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf)
    gl.bufferData(gl.ARRAY_BUFFER, geom.curPos, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(locPos)
    gl.vertexAttribPointer(locPos, 3, gl.FLOAT, false, 0, 0)

    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf)
    gl.bufferData(gl.ARRAY_BUFFER, geom.curNorm, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(locNorm)
    gl.vertexAttribPointer(locNorm, 3, gl.FLOAT, false, 0, 0)

    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuf)
    gl.enableVertexAttribArray(locColor)
    gl.vertexAttribPointer(locColor, 3, gl.FLOAT, false, 0, 0)

    if (locColorAlt >= 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, colorAltBuf)
      gl.enableVertexAttribArray(locColorAlt)
      gl.vertexAttribPointer(locColorAlt, 3, gl.FLOAT, false, 0, 0)
    }

    if (locUv >= 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf)
      gl.enableVertexAttribArray(locUv)
      gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, 0, 0)
    }

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf)
    gl.drawElements(gl.TRIANGLES, geom.indices.length, gl.UNSIGNED_SHORT, 0)

    raf = requestAnimationFrame(tick)
  }

  raf = requestAnimationFrame(tick)

  return () => {
    running = false
    cancelAnimationFrame(raf)
    gl.deleteBuffer(posBuf)
    gl.deleteBuffer(normBuf)
    gl.deleteBuffer(colorBuf)
    gl.deleteBuffer(colorAltBuf)
    gl.deleteBuffer(uvBuf)
    gl.deleteBuffer(idxBuf)
    gl.deleteProgram(prog)
  }
}
