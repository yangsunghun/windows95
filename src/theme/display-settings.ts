import type { CSSProperties } from 'react'
import type { PatternId } from './desktop-patterns'
import { getPatternTileUrl } from './desktop-patterns'
import {
  getWallpaperImageUrl,
  migrateLegacyWallpaperId,
  type WallpaperId,
} from './display-background-catalog'

export type { PatternId } from './desktop-patterns'
export type { WallpaperId } from './display-background-catalog'
export {
  WALLPAPER_OPTIONS,
  WALLPAPER_IMAGE_SRC,
  getWallpaperImageUrl,
} from './display-background-catalog'
export { PATTERN_OPTIONS } from './desktop-patterns'

export type ColorSchemeId =
  | 'standard'
  | 'desert'
  | 'dusk'
  | 'rainy-day'
  | 'high-contrast-black'

export type ScreensaverId =
  | 'none'
  | 'blank'
  | 'starfield'
  | 'flying-windows'
  | 'mystify'
  | 'bezier'
  | 'marquee'
  | 'pipes-3d'
  | 'flower-box'
  | 'maze-3d'

export type FontSizeSetting = 'small' | 'large'

export type ColorPaletteSetting = '16' | '256' | 'high-color'

export type DisplaySettings = {
  scheme: ColorSchemeId
  pattern: PatternId
  wallpaper: WallpaperId
  wallpaperMode: 'tile' | 'center'
  desktopColor: string
  customWallpaperUrl?: string
  customWallpaperName?: string
  customPatternRows?: number[]
  screensaver: ScreensaverId
  screensaverTimeoutSec: number
  fontSize: FontSizeSetting
  colorPalette: ColorPaletteSetting
  desktopWidth: number
  desktopHeight: number
}

const STORAGE_KEY = 'w95.display.v1'

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  scheme: 'standard',
  pattern: 'none',
  wallpaper: 'none',
  wallpaperMode: 'center',
  desktopColor: '#008080',
  screensaver: 'starfield',
  screensaverTimeoutSec: 60,
  fontSize: 'small',
  colorPalette: '16',
  desktopWidth: 800,
  desktopHeight: 600,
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

const VALID_SCREENSAVERS = new Set<ScreensaverId>([
  'none',
  'blank',
  'starfield',
  'flying-windows',
  'mystify',
  'bezier',
  'marquee',
  'pipes-3d',
  'flower-box',
  'maze-3d',
])

export function loadDisplaySettings(): DisplaySettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_DISPLAY_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<DisplaySettings> & {
      pattern?: PatternId
      wallpaper?: string
    }
    const wallpaper = migrateLegacyWallpaperId(parsed.wallpaper ?? 'none')
    return {
      scheme: parsed.scheme ?? DEFAULT_DISPLAY_SETTINGS.scheme,
      pattern: parsed.pattern ?? DEFAULT_DISPLAY_SETTINGS.pattern,
      wallpaper,
      wallpaperMode: parsed.wallpaperMode ?? DEFAULT_DISPLAY_SETTINGS.wallpaperMode,
      desktopColor: parsed.desktopColor ?? DEFAULT_DISPLAY_SETTINGS.desktopColor,
      customWallpaperUrl: parsed.customWallpaperUrl,
      customWallpaperName: parsed.customWallpaperName,
      customPatternRows:
        parsed.customPatternRows?.length === 8 ? parsed.customPatternRows : undefined,
      screensaver:
        parsed.screensaver && VALID_SCREENSAVERS.has(parsed.screensaver)
          ? parsed.screensaver
          : DEFAULT_DISPLAY_SETTINGS.screensaver,
      screensaverTimeoutSec:
        typeof parsed.screensaverTimeoutSec === 'number'
          ? Math.max(10, Math.min(600, parsed.screensaverTimeoutSec))
          : DEFAULT_DISPLAY_SETTINGS.screensaverTimeoutSec,
      fontSize: parsed.fontSize ?? DEFAULT_DISPLAY_SETTINGS.fontSize,
      colorPalette:
        parsed.colorPalette === '16' ||
        parsed.colorPalette === '256' ||
        parsed.colorPalette === 'high-color'
          ? parsed.colorPalette
          : DEFAULT_DISPLAY_SETTINGS.colorPalette,
      desktopWidth:
        typeof parsed.desktopWidth === 'number'
          ? parsed.desktopWidth
          : DEFAULT_DISPLAY_SETTINGS.desktopWidth,
      desktopHeight:
        typeof parsed.desktopHeight === 'number'
          ? parsed.desktopHeight
          : DEFAULT_DISPLAY_SETTINGS.desktopHeight,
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

  root.style.setProperty('--w95-desktop', settings.desktopColor)
  root.style.setProperty('--w95-face', tokens.face)
  root.style.setProperty('--w95-light', tokens.light)
  root.style.setProperty('--w95-highlight', tokens.highlight)
  root.style.setProperty('--w95-shadow', tokens.shadow)
  root.style.setProperty('--w95-dark', tokens.dark)
  root.style.setProperty('--w95-title', tokens.title)
  root.style.setProperty('--w95-title-text', tokens.titleText)
  root.style.setProperty('--w95-title-inactive', tokens.titleInactive)
  root.style.setProperty('--w95-title-inactive-text', tokens.titleInactiveText)
  root.style.setProperty('--w95-font-size', settings.fontSize === 'large' ? '13px' : '11px')
  root.dataset.w95Scheme = settings.scheme
  root.dataset.w95FontSize = settings.fontSize
}

export function getWorkspaceBackgroundStyle(settings: DisplaySettings): CSSProperties {
  const baseColor = settings.desktopColor
  const fg = COLOR_SCHEMES[settings.scheme].dark
  const patternUrl =
    settings.customPatternRows?.length === 8
      ? getPatternTileUrl('bricks', fg, baseColor, settings.customPatternRows)
      : settings.pattern !== 'none'
        ? getPatternTileUrl(settings.pattern, fg, baseColor)
        : null

  const wallpaperUrl =
    settings.customWallpaperUrl ??
    (settings.wallpaper !== 'none' ? getWallpaperImageUrl(settings.wallpaper) : null)

  const showPattern =
    Boolean(patternUrl) &&
    ((settings.wallpaper === 'none' && !settings.customWallpaperUrl) ||
      settings.wallpaperMode === 'center')

  const images: string[] = []
  const repeats: string[] = []
  const positions: string[] = []

  if (wallpaperUrl) {
    images.push(`url(${wallpaperUrl})`)
    if (settings.wallpaperMode === 'tile') {
      repeats.push('repeat')
      positions.push('top left')
    } else {
      repeats.push('no-repeat')
      positions.push('center center')
    }
  }

  if (showPattern && patternUrl) {
    images.push(`url(${patternUrl})`)
    repeats.push('repeat')
    positions.push('top left')
  }

  if (images.length === 0) {
    return { backgroundColor: baseColor }
  }

  return {
    backgroundColor: baseColor,
    backgroundImage: images.join(', '),
    backgroundRepeat: repeats.join(', '),
    backgroundPosition: positions.join(', '),
  }
}

export const COLOR_SCHEME_OPTIONS: readonly ColorSchemeId[] = [
  'standard',
  'desert',
  'dusk',
  'rainy-day',
  'high-contrast-black',
]

export const SCREENSAVER_OPTIONS: readonly ScreensaverId[] = [
  'none',
  'blank',
  'starfield',
  'flying-windows',
  'mystify',
  'bezier',
  'marquee',
  'pipes-3d',
  'flower-box',
  'maze-3d',
]

export const SCREENSAVER_TIMEOUT_OPTIONS = [10, 30, 60, 120, 300] as const

export const FONT_SIZE_OPTIONS: readonly FontSizeSetting[] = ['small', 'large']

export const COLOR_PALETTE_OPTIONS: readonly ColorPaletteSetting[] = ['16', '256', 'high-color']

export const DESKTOP_AREA_PRESETS: readonly { w: number; h: number }[] = [
  { w: 640, h: 480 },
  { w: 800, h: 600 },
  { w: 1024, h: 768 },
]