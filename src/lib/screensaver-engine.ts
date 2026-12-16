import type { ScreensaverId } from '../theme/display-settings'

type ActiveSaverId = Exclude<ScreensaverId, 'none'>

function runLazyWebGL(
  loader: () => Promise<(canvas: HTMLCanvasElement, isMini: boolean) => () => void>,
  canvas: HTMLCanvasElement,
  isMini: boolean,
): () => void {
  let cancelled = false
  let cleanup: (() => void) | null = null
  void loader().then((runner) => {
    if (cancelled) return
    cleanup = runner(canvas, isMini)
  })
  return () => {
    cancelled = true
    cleanup?.()
  }
}

/**
 * Exact `windowslogo` (0xFF) TrueType glyph outline extracted directly from
 * Windows 95 RTM `WIN95_04.CAB -> WINGDING.TTF` (normalized to width=100, centered at 0,0).
 */
const WINGDINGS_WINLOGO_SVG_PATH =
  'M-46.45 -33.73V-30.66L-50 -29.2V-32.22ZM-46.82 -23.77V-21.01L-49.69 -19.71V-22.42ZM-46.82 -13.76V-11.05L-49.69 -9.75V-12.46ZM-46.45 -3.91V-0.83L-50 0.63V-2.35ZM-46.82 6.47V9.12L-49.69 10.43V7.72ZM-46.82 16.58V19.29L-49.69 20.59V17.94ZM-46.45 26.33V29.46L-50 30.92V27.95ZM-37.49 -32.01V-28.42L-42.28 -26.59V-30.14ZM-37.75 -21.58V-18.3L-41.61 -16.79V-20.07ZM-37.75 -11.52V-8.29L-41.61 -6.78V-10.11ZM-37.49 -1.82V1.72L-42.28 3.6V0.05ZM-37.75 8.6V11.84L-41.61 13.4V10.06ZM-37.75 18.77V22L-41.61 23.57V20.28ZM-37.49 28.52V32.06L-42.28 34.05V30.5ZM-28.52 -29.77V-25.5L-34.72 -23.04V-27.27ZM-28.83 -19.29V-15.48L-34.05 -13.45V-17.15ZM-28.83 -9.23V-5.47L-34.05 -3.39V-7.14ZM-28.52 0.42V4.69L-34.72 7.14V2.92ZM-28.83 10.9V14.65L-34.05 16.79V13.03ZM-28.83 20.65V24.5L-34.05 26.59V22.84ZM-28.52 30.4V34.67L-34.72 37.17V32.9ZM-18.72 -30.03V-24.4L-26.49 -21.27V-26.85ZM-19.13 -19.55V-14.39L-25.65 -11.73V-16.89ZM-19.13 -9.49V-4.38L-25.65 -1.72V-6.88ZM-18.72 0.21V5.84L-26.49 8.92V3.28ZM-19.13 10.69V15.85L-25.65 18.46V13.3ZM-19.13 20.44V25.6L-25.65 28.21V23.1ZM-18.72 30.14V35.77L-26.49 38.89V33.32ZM-8.45 -30.97V-23.62L-17.1 -20.07V-27.42ZM-8.86 -19.92V-13.76L-16.27 -10.79V-17ZM-8.86 -10.32V-4.12L-16.27 -1.2V-7.35ZM-8.45 -0.78V6.57L-17.1 10.06V2.71ZM-8.86 10.22V16.48L-16.27 19.34V13.19ZM-8.86 20.02V26.23L-16.27 29.2V22.99ZM-8.45 29.2V36.55L-17.1 40.04V32.69ZM2.03 -34.67V-24.61L-7.19 -20.75V-30.14Q-2.4 -32.9 2.03 -34.67ZM2.03 -23.57V-14.86L-7.19 -10.95V-19.71ZM2.03 -13.76V-4.95L-7.19 -1.04V-9.85ZM2.03 -3.86V4.85L-7.19 8.76V0ZM2.03 5.94V14.91L-7.19 18.87V9.85ZM2.03 16.01V24.77L-7.19 28.78V19.92ZM2.03 25.86V35.25Q-3.39 37.33 -7.19 39.26V29.82ZM50 -34.31V36.13Q41.08 30.29 27.74 30.29Q16.68 30.29 3.02 34.88V25.5Q10.27 22.63 18.98 21.38V-1.56Q11.63 -0.63 3.02 3.55V-3.18Q10.48 -6.62 18.98 -7.87V-30.14Q11.31 -28.68 3.02 -25.18V-35.09Q15.17 -40.04 26.85 -40.04Q39.42 -40.04 50 -34.31ZM40.77 -28Q34.98 -30.92 26.9 -30.92Q25.96 -30.92 25.03 -30.81V-8.29L27.11 -8.34Q34.05 -8.34 40.77 -6.15ZM40.77 0.52Q34.57 -2.19 27.01 -2.19Q26.07 -2.19 25.03 -2.09V20.86H27.11Q34.67 20.86 40.77 22.73ZM46.82 39V37.49H46.19V37.23H47.71V37.49H47.08V39ZM47.91 39V37.23H48.33L48.96 38.58L49.58 37.23H50V39H49.74V37.54L49.11 38.89H48.8L48.18 37.54V39Z'

let cachedWinLogoPath: Path2D | null = null
function getWinLogoPath(): Path2D | null {
  if (typeof Path2D === 'undefined') return null
  if (!cachedWinLogoPath) {
    cachedWinLogoPath = new Path2D(WINGDINGS_WINLOGO_SVG_PATH)
  }
  return cachedWinLogoPath
}

/* ============================================================================
 * 1. Blank Screen (SCRNSAVE.SCR)
 * ========================================================================== */
function startBlank(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  return () => {
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
}

/* ============================================================================
 * 2. Starfield Simulation (SSSTARS.SCR) — Crisp 4-tier pixel warp stars
 * ========================================================================== */
function startStarfield(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, isMini: boolean) {
  const count = isMini ? 90 : 280
  type Star = { x: number; y: number; z: number }

  const spawn = (randomZ: boolean): Star => {
    let x: number
    let y: number
    do {
      x = (Math.random() - 0.5) * 2
      y = (Math.random() - 0.5) * 2
    } while (Math.abs(x) < 0.04 && Math.abs(y) < 0.04)
    return {
      x,
      y,
      z: randomZ ? 0.05 + Math.random() * 0.95 : 0.92 + Math.random() * 0.08,
    }
  }

  const stars: Star[] = Array.from({ length: count }, () => spawn(true))

  return (dt: number) => {
    const w = canvas.width
    const h = canvas.height
    const cx = w * 0.5
    const cy = h * 0.5
    const fov = Math.min(w, h) * 0.62
    const speed = 0.42 * dt

    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, w, h)

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i]
      s.z -= speed
      if (s.z <= 0.015) {
        stars[i] = spawn(false)
        continue
      }

      const px = cx + (s.x / s.z) * fov
      const py = cy + (s.y / s.z) * fov

      if (px < -4 || px > w + 4 || py < -4 || py > h + 4) {
        stars[i] = spawn(false)
        continue
      }

      const closeness = 1 - s.z
      if (closeness < 0.35) {
        ctx.fillStyle = '#606060'
        ctx.fillRect(Math.round(px), Math.round(py), 1, 1)
      } else if (closeness < 0.65) {
        ctx.fillStyle = '#a8a8a8'
        const sz = isMini ? 1 : 2
        ctx.fillRect(Math.round(px), Math.round(py), sz, sz)
      } else if (closeness < 0.85) {
        ctx.fillStyle = '#e0e0e0'
        const sz = isMini ? 2 : 3
        ctx.fillRect(Math.round(px), Math.round(py), sz, sz)
      } else {
        ctx.fillStyle = '#ffffff'
        const sz = isMini ? 2 : 4
        ctx.fillRect(Math.round(px - sz / 2), Math.round(py - sz / 2), sz, sz)
      }
    }
  }
}

/* ============================================================================
 * 3. Flying Windows (SSFLYWIN.SCR) — Authentic Wingdings 0xFF monochrome VGA logos
 * ========================================================================== */
const SSFLYWIN_VGA_COLORS = [
  '#ff0000',
  '#00ff00',
  '#0000ff',
  '#ffff00',
  '#00ffff',
  '#ff00ff',
  '#ffffff',
  '#800000',
  '#008000',
  '#008080',
  '#808000',
  '#800080',
  '#c0c0c0',
] as const

function startFlyingWindows(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  isMini: boolean,
) {
  const path = getWinLogoPath()
  const count = isMini ? 20 : 48
  type Logo = { x: number; y: number; z: number; color: string }

  const spawn = (randomZ: boolean): Logo => {
    let x: number
    let y: number
    do {
      x = (Math.random() - 0.5) * 2.0
      y = (Math.random() - 0.5) * 2.0
    } while (Math.abs(x) < 0.06 && Math.abs(y) < 0.06)
    return {
      x,
      y,
      z: randomZ ? 0.08 + Math.random() * 0.92 : 0.96 + Math.random() * 0.04,
      color: SSFLYWIN_VGA_COLORS[Math.floor(Math.random() * SSFLYWIN_VGA_COLORS.length)],
    }
  }

  const logos: Logo[] = Array.from({ length: count }, () => spawn(true))

  return (dt: number) => {
    const w = canvas.width
    const h = canvas.height
    const cx = w * 0.5
    const cy = h * 0.5
    const fov = Math.min(w, h) * 0.58
    const speed = 0.27 * dt

    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, w, h)

    for (let i = 0; i < logos.length; i++) {
      logos[i].z -= speed
      if (logos[i].z <= 0.035) {
        logos[i] = spawn(false)
      }
    }

    const sorted = [...logos].sort((a, b) => b.z - a.z)
    const maxWidth = isMini ? 26 : 112

    for (const logo of sorted) {
      const px = cx + (logo.x / logo.z) * fov
      const py = cy + (logo.y / logo.z) * fov
      const width = Math.min(maxWidth, (isMini ? 4.2 : 14.5) / logo.z)

      if (px < -width || px > w + width || py < -width || py > h + width) {
        continue
      }

      if (width < 3 || !path) {
        ctx.fillStyle = logo.color
        ctx.fillRect(Math.round(px), Math.round(py), Math.max(1, Math.round(width)), Math.max(1, Math.round(width)))
        continue
      }

      ctx.save()
      ctx.translate(px, py)
      const scale = width / 100
      ctx.scale(scale, scale)
      ctx.fillStyle = logo.color
      ctx.fill(path, 'evenodd')
      ctx.restore()
    }
  }
}

/* ============================================================================
 * 4. Mystify Your Mind (SSMYST.SCR) — Crisp 1px bouncing wireframe polygons
 * ========================================================================== */
function startMystify(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, isMini: boolean) {
  type Vertex = { x: number; y: number; vx: number; vy: number }
  type Ribbon = {
    vertices: Vertex[]
    trail: Array<Array<{ x: number; y: number }>>
    hue: number
    hueSpeed: number
    sampleAccum: number
  }

  const trailCount = isMini ? 7 : 10
  const baseSpeed = isMini ? 52 : 185

  const makeRibbon = (hue: number, hueSpeed: number): Ribbon => ({
    vertices: Array.from({ length: 4 }, () => {
      const angle = Math.random() * Math.PI * 2
      const spd = baseSpeed * (0.7 + Math.random() * 0.65)
      return {
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
      }
    }),
    trail: [],
    hue,
    hueSpeed,
    sampleAccum: 0,
  })

  const ribbons: Ribbon[] = [makeRibbon(185, 16), makeRibbon(310, 12)]

  return (dt: number) => {
    const w = canvas.width
    const h = canvas.height

    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, w, h)

    for (const r of ribbons) {
      r.hue = (r.hue + r.hueSpeed * dt) % 360

      for (const v of r.vertices) {
        v.x += v.vx * dt
        v.y += v.vy * dt
        if (v.x < 1) {
          v.x = 1
          v.vx = Math.abs(v.vx)
        } else if (v.x > w - 1) {
          v.x = w - 1
          v.vx = -Math.abs(v.vx)
        }
        if (v.y < 1) {
          v.y = 1
          v.vy = Math.abs(v.vy)
        } else if (v.y > h - 1) {
          v.y = h - 1
          v.vy = -Math.abs(v.vy)
        }
      }

      r.sampleAccum += dt
      if (r.sampleAccum >= 0.028 || r.trail.length === 0) {
        r.sampleAccum = 0
        r.trail.push(r.vertices.map((v) => ({ x: v.x, y: v.y })))
        if (r.trail.length > trailCount) {
          r.trail.shift()
        }
      }

      ctx.lineWidth = 1
      ctx.strokeStyle = `hsl(${Math.round(r.hue)}, 100%, 56%)`

      for (const pts of r.trail) {
        ctx.beginPath()
        ctx.moveTo(Math.round(pts[0].x) + 0.5, Math.round(pts[0].y) + 0.5)
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(Math.round(pts[i].x) + 0.5, Math.round(pts[i].y) + 0.5)
        }
        ctx.closePath()
        ctx.stroke()
      }
    }
  }
}

/* ============================================================================
 * 5. Curves and Colors (BEZIER.SCR) — Authentic Win95 cubic Bezier ribbon wave
 * ========================================================================== */
function startBezier(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, isMini: boolean) {
  type Pt = { x: number; y: number; vx: number; vy: number }
  const trailLen = isMini ? 22 : 42
  const speed = isMini ? 55 : 210

  const pts: Pt[] = Array.from({ length: 4 }, () => {
    const a = Math.random() * Math.PI * 2
    const spd = speed * (0.65 + Math.random() * 0.7)
    return {
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
    }
  })

  type CurveSnapshot = {
    coords: [number, number, number, number, number, number, number, number]
    color: string
  }

  const history: CurveSnapshot[] = []
  let hue = Math.random() * 360
  let sampleAccum = 0

  return (dt: number) => {
    const w = canvas.width
    const h = canvas.height

    hue = (hue + 26 * dt) % 360

    for (const p of pts) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.x < 1) {
        p.x = 1
        p.vx = Math.abs(p.vx)
      } else if (p.x > w - 1) {
        p.x = w - 1
        p.vx = -Math.abs(p.vx)
      }
      if (p.y < 1) {
        p.y = 1
        p.vy = Math.abs(p.vy)
      } else if (p.y > h - 1) {
        p.y = h - 1
        p.vy = -Math.abs(p.vy)
      }
    }

    sampleAccum += dt
    if (sampleAccum >= 0.022 || history.length === 0) {
      sampleAccum = 0
      history.push({
        coords: [pts[0].x, pts[0].y, pts[1].x, pts[1].y, pts[2].x, pts[2].y, pts[3].x, pts[3].y],
        color: `hsl(${Math.round(hue)}, 100%, 54%)`,
      })
      if (history.length > trailLen) {
        history.shift()
      }
    }

    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, w, h)
    ctx.lineWidth = 1

    for (const snap of history) {
      const [x0, y0, x1, y1, x2, y2, x3, y3] = snap.coords
      ctx.strokeStyle = snap.color
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3)
      ctx.stroke()
    }
  }
}

/* ============================================================================
 * 6. Scrolling Marquee (SSMARQUE.SCR) — Authentic Win95 scrolling banner text
 * ========================================================================== */
function startMarquee(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, isMini: boolean) {
  const text = 'Microsoft Windows 95'
  const fontSize = isMini ? 14 : 52
  const speed = isMini ? 48 : 220

  let x = canvas.width + 12
  let y = Math.round(canvas.height * 0.5)
  const pickY = (h: number) => {
    const pad = Math.max(fontSize, 20)
    const span = Math.max(10, h - pad * 2)
    return Math.round(pad + Math.random() * span)
  }

  return (dt: number) => {
    const w = canvas.width
    const h = canvas.height

    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, w, h)

    ctx.font = `bold ${fontSize}px "Times New Roman", Georgia, serif`
    ctx.textBaseline = 'middle'
    const textW = ctx.measureText(text).width

    x -= speed * dt
    if (x < -textW - 16) {
      x = w + 16
      y = pickY(h)
    }

    ctx.fillStyle = '#00ffff'
    ctx.fillText(text, Math.round(x), y)
  }
}

/**
 * Starts a frame-rate independent authentic Windows 95 RTM screensaver loop on the given canvas.
 * Works identically for fullscreen overlays and the 152x112 Display Properties CRT preview.
 */
export function runScreensaverCanvas(
  canvas: HTMLCanvasElement,
  saverId: ActiveSaverId,
  options: { isMini?: boolean } = {},
): () => void {
  const isMini = Boolean(options.isMini)

  if (saverId === 'pipes-3d') {
    return runLazyWebGL(
      () => import('./pipes-3d-webgl').then((m) => m.runPipes3DWebGL),
      canvas,
      isMini,
    )
  }

  if (saverId === 'flower-box') {
    return runLazyWebGL(
      () => import('./flower-box-webgl').then((m) => m.runFlowerBoxWebGL),
      canvas,
      isMini,
    )
  }

  if (saverId === 'maze-3d') {
    return runLazyWebGL(
      () => import('./maze-3d-webgl').then((m) => m.runMaze3DWebGL),
      canvas,
      isMini,
    )
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}

  let stepFn: (dt: number) => void

  switch (saverId) {
    case 'blank':
      stepFn = startBlank(canvas, ctx)
      break
    case 'starfield':
      stepFn = startStarfield(canvas, ctx, isMini)
      break
    case 'flying-windows':
      stepFn = startFlyingWindows(canvas, ctx, isMini)
      break
    case 'mystify':
      stepFn = startMystify(canvas, ctx, isMini)
      break
    case 'bezier':
      stepFn = startBezier(canvas, ctx, isMini)
      break
    case 'marquee':
      stepFn = startMarquee(canvas, ctx, isMini)
      break
  }

  let running = true
  let raf = 0
  let lastTs = performance.now()

  const tick = (now: number) => {
    if (!running) return
    const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000))
    lastTs = now
    stepFn(dt)
    raf = requestAnimationFrame(tick)
  }

  raf = requestAnimationFrame(tick)
  return () => {
    running = false
    cancelAnimationFrame(raf)
  }
}
