export type BusyCursorKind = 'appstarting' | 'wait'

type ActiveToken = {
  id: number
  kind: BusyCursorKind
}

let nextTokenId = 1
const activeTokens = new Map<number, ActiveToken>()
let preloaded = false

function preloadCursors(): void {
  if (preloaded || typeof window === 'undefined') return
  preloaded = true
  for (const src of ['/cursors/appstarting.png', '/cursors/wait.png']) {
    const img = new Image()
    img.src = src
  }
}

if (typeof window !== 'undefined') {
  preloadCursors()
}

function resolveMode(): BusyCursorKind | null {
  let hasAppStart = false
  for (const token of activeTokens.values()) {
    if (token.kind === 'wait') return 'wait'
    hasAppStart = true
  }
  return hasAppStart ? 'appstarting' : null
}

function syncBusyCursor(): void {
  if (typeof document === 'undefined') return
  const nextKind = resolveMode()
  if (!nextKind) {
    delete document.documentElement.dataset.busyCursor
  } else {
    document.documentElement.dataset.busyCursor = nextKind
  }
}

/**
 * Activates the authentic default Windows 95 busy cursor extracted from USER.EXE
 * (`appstarting`: arrow + hourglass, `wait`: classic hourglass).
 * Returns an idempotent cleanup function to release the busy state.
 */
export function beginBusy(kind: BusyCursorKind = 'appstarting'): () => void {
  preloadCursors()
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
