import type { CSSProperties } from 'react'

export type ColorSchemeId =
  | 'standard'
  | 'desert'
  | 'dusk'
  | 'rainy-day'
  | 'high-contrast-black'

export type WallpaperId = 'none' | 'clouds' | 'tiles' | 'bricks' | 'waves'

export type ScreensaverId = 'none' | 'starfield' | 'flying-windows' | 'mystify'

export type DisplaySettings = {
  scheme: ColorSchemeId
  wallpaper: WallpaperId
  wallpaperMode: 'tile' | 'center'
  desktopColor: string
  screensaver: ScreensaverId
  screensaverTimeoutSec: number
}

const STORAGE_KEY = 'w95.display.v1'

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  scheme: 'standard',
  wallpaper: 'none',
  wallpaperMode: 'center',
  desktopColor: '#008080',
  screensaver: 'starfield',
  screensaverTimeoutSec: 60,
}

export type ThemeTokens = {
  desktop: string
  face: string
  light: string
  highlight: string
  shadow: string
  dark: string
  title: string
  titleText: string
  titleInactive: string
  titleInactiveText: string
}

export const COLOR_SCHEMES: Record<ColorSchemeId, ThemeTokens> = {
  standard: {
    desktop: '#008080',
    face: '#c0c0c0',
    light: '#dfdfdf',
    highlight: '#ffffff',
    shadow: '#808080',
    dark: '#000000',
    title: '#000080',
    titleText: '#ffffff',
    titleInactive: '#808080',
    titleInactiveText: '#c0c0c0',
  },
  desert: {
    desktop: '#c4a46b',
    face: '#ece9d8',
    light: '#f6f3e8',
    highlight: '#ffffff',
    shadow: '#9a8b6a',
    dark: '#3d3422',
    title: '#4a3f28',
    titleText: '#ffffff',
    titleInactive: '#9a8b6a',
    titleInactiveText: '#ece9d8',
  },
  dusk: {
    desktop: '#2c4a6b',
    face: '#b8b4c8',
    light: '#d4d0e0',
    highlight: '#ece8f4',
    shadow: '#6a6478',
    dark: '#1a1424',
    title: '#3d2858',
    titleText: '#ffffff',
    titleInactive: '#6a6478',
    titleInactiveText: '#c8c4d4',
  },
  'rainy-day': {
    desktop: '#5a6a78',
    face: '#b4b8bc',
    light: '#d0d4d8',
    highlight: '#e8eaec',
    shadow: '#6c7078',
    dark: '#202428',
    title: '#384858',
    titleText: '#ffffff',
    titleInactive: '#6c7078',
    titleInactiveText: '#c0c4c8',
  },
  'high-contrast-black': {
    desktop: '#000000',
    face: '#000000',
    light: '#ffffff',
    highlight: '#ffffff',
    shadow: '#808080',
    dark: '#ffffff',
    title: '#000000',
    titleText: '#ffffff',
    titleInactive: '#404040',
    titleInactiveText: '#ffffff',
  },
}

/** Win95 install media bitmaps (see `public/wallpapers/`). */
export const WALLPAPER_IMAGE_SRC: Record<Exclude<WallpaperId, 'none'>, string> = {
  clouds: '/wallpapers/clouds.bmp',
  tiles: '/wallpapers/circles.bmp',
  bricks: '/wallpapers/red-blocks.bmp',
  waves: '/wallpapers/waves.bmp',
}

export function getWallpaperImageUrl(wallpaper: WallpaperId): string | null {
  if (wallpaper === 'none') return null
  return WALLPAPER_IMAGE_SRC[wallpaper]
}

export function loadDisplaySettings(): DisplaySettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_DISPLAY_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<DisplaySettings>
    return {
      scheme: parsed.scheme ?? DEFAULT_DISPLAY_SETTINGS.scheme,
      wallpaper: parsed.wallpaper ?? DEFAULT_DISPLAY_SETTINGS.wallpaper,
      wallpaperMode: parsed.wallpaperMode ?? DEFAULT_DISPLAY_SETTINGS.wallpaperMode,
      desktopColor: parsed.desktopColor ?? DEFAULT_DISPLAY_SETTINGS.desktopColor,
      screensaver: parsed.screensaver ?? DEFAULT_DISPLAY_SETTINGS.screensaver,
      screensaverTimeoutSec:
        typeof parsed.screensaverTimeoutSec === 'number'
          ? Math.max(10, Math.min(600, parsed.screensaverTimeoutSec))
          : DEFAULT_DISPLAY_SETTINGS.screensaverTimeoutSec,
    }
  } catch {
    return { ...DEFAULT_DISPLAY_SETTINGS }
  }
}

export function saveDisplaySettings(settings: DisplaySettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // ignore
  }
}

export function applyDisplaySettingsToDocument(settings: DisplaySettings): void {
  const tokens = COLOR_SCHEMES[settings.scheme]
  const root = document.documentElement
  const desktopBase =
    settings.wallpaper === 'none' ? settings.desktopColor : settings.desktopColor

  root.style.setProperty('--w95-desktop', desktopBase)
  root.style.setProperty('--w95-face', tokens.face)
  root.style.setProperty('--w95-light', tokens.light)
  root.style.setProperty('--w95-highlight', tokens.highlight)
  root.style.setProperty('--w95-shadow', tokens.shadow)
  root.style.setProperty('--w95-dark', tokens.dark)
  root.style.setProperty('--w95-title', tokens.title)
  root.style.setProperty('--w95-title-text', tokens.titleText)
  root.style.setProperty('--w95-title-inactive', tokens.titleInactive)
  root.style.setProperty('--w95-title-inactive-text', tokens.titleInactiveText)
  root.dataset.w95Scheme = settings.scheme
}

export function getWorkspaceBackgroundStyle(settings: DisplaySettings): CSSProperties {
  const imageUrl = getWallpaperImageUrl(settings.wallpaper)
  const baseColor = settings.desktopColor

  if (!imageUrl) {
    return { backgroundColor: baseColor }
  }

  const backgroundImage = `url(${imageUrl})`

  if (settings.wallpaperMode === 'tile') {
    return {
      backgroundColor: baseColor,
      backgroundImage,
      backgroundRepeat: 'repeat',
      backgroundPosition: 'top left',
    }
  }

  return {
    backgroundColor: baseColor,
    backgroundImage,
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
  }
}

export const COLOR_SCHEME_OPTIONS: readonly ColorSchemeId[] = [
  'standard',
  'desert',
  'dusk',
  'rainy-day',
  'high-contrast-black',
]

export const WALLPAPER_OPTIONS: readonly WallpaperId[] = [
  'none',
  'clouds',
  'tiles',
  'bricks',
  'waves',
]

export const SCREENSAVER_OPTIONS: readonly ScreensaverId[] = [
  'none',
  'starfield',
  'flying-windows',
  'mystify',
]

export const SCREENSAVER_TIMEOUT_OPTIONS = [10, 30, 60, 120, 300] as const

export const DESKTOP_COLOR_PRESETS = [
  '#008080',
  '#000080',
  '#808080',
  '#000000',
  '#008000',
  '#800000',
  '#808000',
  '#ffffff',
] as const