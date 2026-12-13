export type MouseHandedness = 'right' | 'left'

export type PointerSchemeId = 'default' | 'animated' | 'inverted' | 'large' | 'retro-cross'

export type MouseSettings = {
  handedness: MouseHandedness
  doubleClickSpeed: number // 1 (slow) .. 10 (fast)
  pointerScheme: PointerSchemeId
}

const STORAGE_KEY = 'w95.mouse.v1'

export const DEFAULT_MOUSE_SETTINGS: MouseSettings = {
  handedness: 'right',
  doubleClickSpeed: 5,
  pointerScheme: 'default',
}

export function loadMouseSettings(): MouseSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_MOUSE_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<MouseSettings>
    const handedness: MouseHandedness = parsed.handedness === 'left' ? 'left' : 'right'
    const doubleClickSpeed =
      typeof parsed.doubleClickSpeed === 'number' && Number.isFinite(parsed.doubleClickSpeed)
        ? Math.max(1, Math.min(10, Math.round(parsed.doubleClickSpeed)))
        : DEFAULT_MOUSE_SETTINGS.doubleClickSpeed
    const pointerScheme: PointerSchemeId =
      parsed.pointerScheme === 'animated' ||
      parsed.pointerScheme === 'inverted' ||
      parsed.pointerScheme === 'large' ||
      parsed.pointerScheme === 'retro-cross'
        ? parsed.pointerScheme
        : 'default'
    return { handedness, doubleClickSpeed, pointerScheme }
  } catch {
    return { ...DEFAULT_MOUSE_SETTINGS }
  }
}

export function saveMouseSettings(settings: MouseSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // ignore
  }
  applyMouseSettingsToDocument(settings)
}

export function getDoubleClickThresholdMs(speed: number): number {
  const clamped = Math.max(1, Math.min(10, Math.round(speed)))
  return 760 - (clamped - 1) * 60
}

export function applyMouseSettingsToDocument(settings: MouseSettings): void {
  if (typeof document === 'undefined') return
  if (settings.pointerScheme === 'default') {
    document.documentElement.removeAttribute('data-w95-cursor')
  } else {
    document.documentElement.setAttribute('data-w95-cursor', settings.pointerScheme)
  }
}
