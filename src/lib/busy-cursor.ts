import { loadMouseSettings, type PointerSchemeId } from './mouse-settings'

export type BusyCursorKind = 'appstarting' | 'wait'

export const ANIM_APPSTART_FRAMES = Array.from(
  { length: 10 },
  (_, i) => `/cursors/anim-appstart-${i}.png`,
)
export const ANIM_WAIT_FRAMES = Array.from(
  { length: 15 },
  (_, i) => `/cursors/anim-wait-${i}.png`,
)

const FRAME_INTERVAL_MS = 105

type ActiveToken = {
  id: number
  kind: BusyCursorKind
}

let nextTokenId = 1
const activeTokens = new Map<number, ActiveToken>()
let currentKind: BusyCursorKind | null = null
let currentScheme: PointerSchemeId = 'default'
let frameIndex = 0
let timerId: number | null = null
let preloadedStatic = false
let preloadedAnimated = false

function preloadStaticCursors(): void {
  if (preloadedStatic || typeof window === 'undefined') return
  preloadedStatic = true
  for (const src of [
    '/cursors/appstarting.png',
    '/cursors/wait.png',
    '/cursors/large-appstarting.png',
    '/cursors/large-wait.png',
    '/cursors/inv-appstarting.png',
    '/cursors/inv-wait.png',
  ]) {
    const img = new Image()
    img.src = src
  }
}

export function preloadAnimatedCursors(): void {
  if (preloadedAnimated || typeof window === 'undefined') return
  preloadedAnimated = true
  for (const src of [...ANIM_APPSTART_FRAMES, ...ANIM_WAIT_FRAMES]) {
    const img = new Image()
    img.src = src
  }
}

if (typeof window !== 'undefined') {
  preloadStaticCursors()
  if (loadMouseSettings().pointerScheme === 'animated') {
    preloadAnimatedCursors()
  }
}

function getActivePointerScheme(): PointerSchemeId {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-w95-cursor')
    if (
      attr === 'animated' ||
      attr === 'inverted' ||
      attr === 'large' ||
      attr === 'retro-cross'
    ) {
      return attr
    }
  }
  return loadMouseSettings().pointerScheme
}

function resolveMode(): BusyCursorKind | null {
  let hasAppStart = false
  for (const token of activeTokens.values()) {
    if (token.kind === 'wait') return 'wait'
    hasAppStart = true
  }
  return hasAppStart ? 'appstarting' : null
}

function buildCursorCss(kind: BusyCursorKind, scheme: PointerSchemeId, idx: number): string {
  const fallback = kind === 'wait' ? 'wait' : 'progress'
  if (scheme === 'animated') {
    const frames = kind === 'wait' ? ANIM_WAIT_FRAMES : ANIM_APPSTART_FRAMES
    const src = frames[idx % frames.length]
    const hotspot = kind === 'wait' ? '16 15' : '0 0'
    return `url('${src}') ${hotspot}, ${fallback}`
  }
  if (scheme === 'large') {
    const src = kind === 'wait' ? '/cursors/large-wait.png' : '/cursors/large-appstarting.png'
    const hotspot = kind === 'wait' ? '16 16' : '2 4'
    return `url('${src}') ${hotspot}, ${fallback}`
  }
  if (scheme === 'inverted') {
    const src = kind === 'wait' ? '/cursors/inv-wait.png' : '/cursors/inv-appstarting.png'
    const hotspot = kind === 'wait' ? '16 16' : '0 0'
    return `url('${src}') ${hotspot}, ${fallback}`
  }
  const src = kind === 'wait' ? '/cursors/wait.png' : '/cursors/appstarting.png'
  const hotspot = kind === 'wait' ? '16 16' : '0 0'
  return `url('${src}') ${hotspot}, ${fallback}`
}

function applyBusyCursor(kind: BusyCursorKind, scheme: PointerSchemeId, idx: number): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.busyCursor = kind
  root.style.setProperty('--w95-busy-cursor', buildCursorCss(kind, scheme, idx))
}

function stopTimer(): void {
  if (timerId !== null) {
    window.clearInterval(timerId)
    timerId = null
  }
}

function syncBusyCursor(): void {
  if (typeof document === 'undefined') return
  const nextKind = resolveMode()

  if (!nextKind) {
    stopTimer()
    currentKind = null
    frameIndex = 0
    delete document.documentElement.dataset.busyCursor
    document.documentElement.style.removeProperty('--w95-busy-cursor')
    return
  }

  const scheme = getActivePointerScheme()
  if (scheme === 'animated') preloadAnimatedCursors()

  if (nextKind !== currentKind || scheme !== currentScheme) {
    currentKind = nextKind
    currentScheme = scheme
    frameIndex = 0
    applyBusyCursor(nextKind, scheme, 0)
  }

  if (scheme === 'animated') {
    if (timerId === null) {
      timerId = window.setInterval(() => {
        if (!currentKind) return
        frameIndex += 1
        applyBusyCursor(currentKind, currentScheme, frameIndex)
      }, FRAME_INTERVAL_MS)
    }
  } else {
    stopTimer()
  }
}

/**
 * Activates the authentic Windows 95 busy cursor matching the active Control Panel Mouse scheme
 * (USER.EXE standard, WIN95_10.CAB animated appstart.ani/hourglas.ani, large, or inverted).
 */
export function beginBusy(kind: BusyCursorKind = 'appstarting'): () => void {
  preloadStaticCursors()
  const id = nextTokenId++
  activeTokens.set(id, { id, kind })
  syncBusyCursor()

  let released = false
  return () => {
    if (released) return
    released = true
    activeTokens.delete(id)
    syncBusyCursor()
  }
}

/** Displays a busy cursor for `durationMs` and invokes `onDone` afterward. Returns a cancel handle. */
export function scheduleWithBusy(
  kind: BusyCursorKind,
  durationMs: number,
  onDone: () => void,
): () => void {
  const release = beginBusy(kind)
  const id = window.setTimeout(() => {
    release()
    onDone()
  }, durationMs)

  return () => {
    window.clearTimeout(id)
    release()
  }
}

/** Pulses a busy cursor for `durationMs` (non-blocking visual feedback). */
export function pulseBusy(kind: BusyCursorKind, durationMs: number): void {
  const release = beginBusy(kind)
  window.setTimeout(release, durationMs)
}

/** Authentic tiered Windows 95 launch durations (ms) per app weight. */
const APP_LAUNCH_DELAYS: Record<string, number> = {
  'internet-explorer': 680,
  paint: 620,
  wordpad: 580,
  solitaire: 480,
  minesweeper: 420,
  computer: 420,
  'control-panel': 440,
  msdos: 460,
  help: 420,
  recycle: 360,
  'display-properties': 400,
  'system-properties': 380,
  'date-time': 320,
  'mouse-properties': 320,
  'sounds-properties': 320,
  'regional-settings': 340,
  find: 320,
  notepad: 240,
  calculator: 240,
  run: 200,
  welcome: 240,
}

export function getAppLaunchDelay(appId: string): number {
  return APP_LAUNCH_DELAYS[appId] ?? 320
}
