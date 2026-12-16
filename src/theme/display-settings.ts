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

export type BuiltinColorSchemeId =
  | 'standard'
  | 'brick'
  | 'desert'
  | 'eggplant'
  | 'high-contrast-black'
  | 'high-contrast-white'
  | 'lilac'
  | 'maple'
  | 'marine'
  | 'plum'
  | 'pumpkin'
  | 'rainy-day'
  | 'rose'
  | 'slate'
  | 'spruce'
  | 'storm'
  | 'wheat'

export type ColorSchemeId = BuiltinColorSchemeId | `custom:${string}`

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

export type ColorPaletteSetting =
  | '16'
  | '256'
  | 'high-color'
  | 'true-color-24'
  | 'true-color-32'

export type RefreshRateSetting = 'default' | 'optimal' | '60' | '75' | '85'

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
  windowBg: string
  windowText: string
  menuBg: string
  menuText: string
  selectedBg: string
  selectedText: string
  messageText: string
  titlebarHeight: number
  menuHeight: number
  scrollbarSize: number
  borderSize: number
  titleFont: string
  titleFontSize: number
  titleFontBold: boolean
  titleFontItalic: boolean
  menuFont: string
  menuFontSize: number
  menuFontBold: boolean
  menuFontItalic: boolean
  messageFont: string
  messageFontSize: number
  messageFontBold: boolean
  messageFontItalic: boolean
}

export type CustomColorScheme = {
  id: `custom:${string}`
  name: string
  tokens: ThemeTokens
}

export type DisplaySettings = {
  scheme: ColorSchemeId
  pattern: PatternId
  wallpaper: WallpaperId
  wallpaperMode: 'tile' | 'center'
  desktopColor: string
  appearanceOverrides?: Partial<ThemeTokens>
  customWallpaperUrl?: string
  customWallpaperName?: string
  customPatternRows?: number[]
  screensaver: ScreensaverId
  screensaverTimeoutSec: number
  fontSize: FontSizeSetting
  colorPalette: ColorPaletteSetting
  desktopWidth: number
  desktopHeight: number
  showTrayIcon: boolean
  refreshRate: RefreshRateSetting
  hwAcceleration: number
}

const STORAGE_KEY = 'w95.display.v1'
const CUSTOM_SCHEMES_STORAGE_KEY = 'w95.display.schemes.v1'

export const WIN95_APPEARANCE_PALETTE: readonly string[] = [
  '#ffffff', '#000000', '#c0c0c0', '#808080',
  '#ff0000', '#800000', '#ffff00', '#808000',
  '#00ff00', '#008000', '#00ffff', '#008080',
  '#0000ff', '#000080', '#ff00ff', '#800080',
  '#c0dcc0', '#a6caf0', '#fffbf0', '#a0a0a4',
]

export const WIN95_APPEARANCE_FONTS: readonly string[] = [
  'MS Sans Serif',
  'Tahoma',
  'Arial',
  'Times New Roman',
  'Courier New',
  'Gulim',
  'Dotum',
]

export const WIN95_APPEARANCE_FONT_SIZES: readonly number[] = [8, 9, 10, 11, 12, 14]

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '')
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ]
}

function toHexRgb(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

export function deriveBevelFromFace(faceHex: string): {
  light: string
  highlight: string
  shadow: string
} {
  const rgb = parseHexRgb(faceHex)
  if (!rgb) {
    return { light: '#dfdfdf', highlight: '#ffffff', shadow: '#808080' }
  }
  const [r, g, b] = rgb
  const luma = 0.299 * r + 0.587 * g + 0.114 * b
  if (luma < 24) {
    return { light: '#c0c0c0', highlight: '#ffffff', shadow: '#808080' }
  }
  return {
    light: toHexRgb(r + (255 - r) * 0.48, g + (255 - g) * 0.48, b + (255 - b) * 0.48),
    highlight: toHexRgb(r + (255 - r) * 0.85, g + (255 - g) * 0.85, b + (255 - b) * 0.85),
    shadow: toHexRgb(r * 0.58, g * 0.58, b * 0.58),
  }
}

const DEFAULT_TYPOGRAPHY_AND_METRICS = {
  titlebarHeight: 18,
  menuHeight: 18,
  scrollbarSize: 16,
  borderSize: 1,
  titleFont: 'MS Sans Serif',
  titleFontSize: 8,
  titleFontBold: true,
  titleFontItalic: false,
  menuFont: 'MS Sans Serif',
  menuFontSize: 8,
  menuFontBold: false,
  menuFontItalic: false,
  messageFont: 'MS Sans Serif',
  messageFontSize: 8,
  messageFontBold: false,
  messageFontItalic: false,
} as const

type SchemeSeed = {
  desktop: string
  face: string
  light?: string
  highlight?: string
  shadow?: string
  dark?: string
  title: string
  titleText?: string
  titleInactive: string
  titleInactiveText: string
  windowBg?: string
  windowText?: string
  menuBg?: string
  menuText?: string
  selectedBg?: string
  selectedText?: string
  messageText?: string
}

function makeScheme(seed: SchemeSeed): ThemeTokens {
  const derived = deriveBevelFromFace(seed.face)
  const dark = seed.dark ?? '#000000'
  const windowText = seed.windowText ?? dark
  return {
    ...DEFAULT_TYPOGRAPHY_AND_METRICS,
    desktop: seed.desktop,
    face: seed.face,
    light: seed.light ?? derived.light,
    highlight: seed.highlight ?? derived.highlight,
    shadow: seed.shadow ?? derived.shadow,
    dark,
    title: seed.title,
    titleText: seed.titleText ?? '#ffffff',
    titleInactive: seed.titleInactive,
    titleInactiveText: seed.titleInactiveText,
    windowBg: seed.windowBg ?? '#ffffff',
    windowText,
    menuBg: seed.menuBg ?? seed.face,
    menuText: seed.menuText ?? dark,
    selectedBg: seed.selectedBg ?? seed.title,
    selectedText: seed.selectedText ?? '#ffffff',
    messageText: seed.messageText ?? dark,
  }
}

export const COLOR_SCHEMES: Record<BuiltinColorSchemeId, ThemeTokens> = {
  standard: makeScheme({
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
  }),
  brick: makeScheme({
    desktop: '#420000',
    face: '#c2bfa5',
    title: '#800000',
    titleInactive: '#8d8961',
    titleInactiveText: '#c2bfa5',
    selectedBg: '#800000',
  }),
  desert: makeScheme({
    desktop: '#a28d68',
    face: '#d5ccbb',
    title: '#008080',
    titleInactive: '#a28d68',
    titleInactiveText: '#ffffff',
    selectedBg: '#008080',
  }),
  eggplant: makeScheme({
    desktop: '#408080',
    face: '#a8b0a8',
    title: '#588078',
    titleInactive: '#907890',
    titleInactiveText: '#d8d0d8',
    selectedBg: '#588078',
  }),
  'high-contrast-black': makeScheme({
    desktop: '#000000',
    face: '#000000',
    light: '#ffffff',
    highlight: '#ffffff',
    shadow: '#808080',
    dark: '#ffffff',
    title: '#800080',
    titleText: '#ffffff',
    titleInactive: '#008000',
    titleInactiveText: '#ffffff',
    windowBg: '#000000',
    windowText: '#ffffff',
    menuBg: '#000000',
    menuText: '#ffffff',
    selectedBg: '#800080',
    selectedText: '#ffffff',
    messageText: '#ffffff',
  }),
  'high-contrast-white': makeScheme({
    desktop: '#ffffff',
    face: '#ffffff',
    light: '#c0c0c0',
    highlight: '#ffffff',
    shadow: '#808080',
    dark: '#000000',
    title: '#000000',
    titleText: '#ffffff',
    titleInactive: '#ffffff',
    titleInactiveText: '#000000',
    windowBg: '#ffffff',
    windowText: '#000000',
    menuBg: '#ffffff',
    menuText: '#000000',
    selectedBg: '#000000',
    selectedText: '#ffffff',
    messageText: '#000000',
  }),
  lilac: makeScheme({
    desktop: '#5a4ea6',
    face: '#aea8d9',
    title: '#5a4ea6',
    titleInactive: '#808080',
    titleInactiveText: '#ffffff',
    selectedBg: '#5a4ea6',
  }),
  maple: makeScheme({
    desktop: '#420000',
    face: '#e6d8ae',
    title: '#800000',
    titleInactive: '#c6a646',
    titleInactiveText: '#ffffff',
    selectedBg: '#c6a646',
  }),
  marine: makeScheme({
    desktop: '#004040',
    face: '#88c0b8',
    title: '#000080',
    titleInactive: '#489088',
    titleInactiveText: '#c8e0d8',
    selectedBg: '#000080',
  }),
  plum: makeScheme({
    desktop: '#404040',
    face: '#a898a0',
    title: '#483850',
    titleInactive: '#786068',
    titleInactiveText: '#d0c8cc',
    selectedBg: '#008080',
  }),
  pumpkin: makeScheme({
    desktop: '#420042',
    face: '#d7a52f',
    title: '#d76200',
    titleInactive: '#a0a064',
    titleInactiveText: '#ffffff',
    selectedBg: '#420042',
  }),
  'rainy-day': makeScheme({
    desktop: '#000000',
    face: '#8399b1',
    title: '#4f657d',
    titleInactive: '#808080',
    titleInactiveText: '#c1ccd9',
    selectedBg: '#4f657d',
  }),
  rose: makeScheme({
    desktop: '#808080',
    face: '#cfb7b7',
    title: '#9f6070',
    titleInactive: '#a1a1a1',
    titleInactiveText: '#e8dcdc',
    selectedBg: '#9f6070',
  }),
  slate: makeScheme({
    desktop: '#29384a',
    face: '#9db9c8',
    title: '#558097',
    titleInactive: '#808080',
    titleInactiveText: '#c8dce6',
    selectedBg: '#558097',
  }),
  spruce: makeScheme({
    desktop: '#426242',
    face: '#a2c8a9',
    title: '#599764',
    titleInactive: '#808080',
    titleInactiveText: '#d2e4d5',
    selectedBg: '#599764',
  }),
  storm: makeScheme({
    desktop: '#000000',
    face: '#c0c0c0',
    light: '#dfdfdf',
    highlight: '#ffffff',
    shadow: '#808080',
    title: '#800080',
    titleInactive: '#808080',
    titleInactiveText: '#c0c0c0',
    selectedBg: '#800080',
  }),
  wheat: makeScheme({
    desktop: '#808000',
    face: '#dedea8',
    title: '#808000',
    titleInactive: '#bcbc41',
    titleInactiveText: '#ffffff',
    selectedBg: '#808000',
  }),
}

export const COLOR_SCHEME_OPTIONS: readonly BuiltinColorSchemeId[] = [
  'standard',
  'brick',
  'desert',
  'eggplant',
  'high-contrast-black',
  'high-contrast-white',
  'lilac',
  'maple',
  'marine',
  'plum',
  'pumpkin',
  'rainy-day',
  'rose',
  'slate',
  'spruce',
  'storm',
  'wheat',
]

export function isBuiltinColorSchemeId(id: string): id is BuiltinColorSchemeId {
  return Object.prototype.hasOwnProperty.call(COLOR_SCHEMES, id)
}

export function loadCustomColorSchemes(): CustomColorScheme[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_SCHEMES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    const result: CustomColorScheme[] = []
    for (const entry of parsed) {
      if (
        entry &&
        typeof entry === 'object' &&
        typeof (entry as CustomColorScheme).id === 'string' &&
        (entry as CustomColorScheme).id.startsWith('custom:') &&
        typeof (entry as CustomColorScheme).name === 'string' &&
        (entry as CustomColorScheme).tokens &&
        typeof (entry as CustomColorScheme).tokens === 'object'
      ) {
        const cast = entry as CustomColorScheme
        result.push({
          id: cast.id,
          name: cast.name,
          tokens: { ...COLOR_SCHEMES.standard, ...cast.tokens },
        })
      }
    }
    return result
  } catch {
    return []
  }
}

export function saveCustomColorSchemes(schemes: readonly CustomColorScheme[]): void {
  try {
    window.localStorage.setItem(CUSTOM_SCHEMES_STORAGE_KEY, JSON.stringify(schemes))
  } catch {
    // ignore
  }
}

export function getBaseTokensForScheme(
  scheme: ColorSchemeId,
  customSchemes?: readonly CustomColorScheme[],
): ThemeTokens {
  if (isBuiltinColorSchemeId(scheme)) {
    return COLOR_SCHEMES[scheme]
  }
  const list = customSchemes ?? loadCustomColorSchemes()
  const found = list.find((s) => s.id === scheme)
  if (found) return found.tokens
  return COLOR_SCHEMES.standard
}

export function resolveThemeTokens(
  settings: DisplaySettings,
  customSchemes?: readonly CustomColorScheme[],
): ThemeTokens {
  const base = getBaseTokensForScheme(settings.scheme, customSchemes)
  return {
    ...base,
    ...settings.appearanceOverrides,
    desktop: settings.desktopColor,
  }
}

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  scheme: 'standard',
  pattern: 'none',
  wallpaper: 'none',
  wallpaperMode: 'center',
  desktopColor: '#008080',
  screensaver: 'starfield',
  screensaverTimeoutSec: 60,
  fontSize: 'small',
  colorPalette: '256',
  desktopWidth: 1024,
  desktopHeight: 768,
  showTrayIcon: false,
  refreshRate: 'optimal',
  hwAcceleration: 3,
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

function migrateLegacySchemeId(raw: string | undefined): ColorSchemeId {
  if (!raw) return DEFAULT_DISPLAY_SETTINGS.scheme
  if (raw === 'dusk') return 'rose'
  if (isBuiltinColorSchemeId(raw)) return raw
  if (raw.startsWith('custom:')) {
    const customs = loadCustomColorSchemes()
    if (customs.some((c) => c.id === raw)) return raw as ColorSchemeId
  }
  return DEFAULT_DISPLAY_SETTINGS.scheme
}

export function loadDisplaySettings(): DisplaySettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_DISPLAY_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<DisplaySettings> & {
      pattern?: PatternId
      wallpaper?: string
      scheme?: string
    }
    const wallpaper = migrateLegacyWallpaperId(parsed.wallpaper ?? 'none')
    const scheme = migrateLegacySchemeId(parsed.scheme)
    return {
      scheme,
      pattern: parsed.pattern ?? DEFAULT_DISPLAY_SETTINGS.pattern,
      wallpaper,
      wallpaperMode: parsed.wallpaperMode ?? DEFAULT_DISPLAY_SETTINGS.wallpaperMode,
      desktopColor: parsed.desktopColor ?? getBaseTokensForScheme(scheme).desktop,
      appearanceOverrides:
        parsed.appearanceOverrides && typeof parsed.appearanceOverrides === 'object'
          ? parsed.appearanceOverrides
          : undefined,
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
        parsed.colorPalette === 'high-color' ||
        parsed.colorPalette === 'true-color-24' ||
        parsed.colorPalette === 'true-color-32'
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
      showTrayIcon:
        typeof parsed.showTrayIcon === 'boolean'
          ? parsed.showTrayIcon
          : DEFAULT_DISPLAY_SETTINGS.showTrayIcon,
      refreshRate:
        parsed.refreshRate === 'default' ||
        parsed.refreshRate === 'optimal' ||
        parsed.refreshRate === '60' ||
        parsed.refreshRate === '75' ||
        parsed.refreshRate === '85'
          ? parsed.refreshRate
          : DEFAULT_DISPLAY_SETTINGS.refreshRate,
      hwAcceleration:
        typeof parsed.hwAcceleration === 'number' && Number.isFinite(parsed.hwAcceleration)
          ? Math.max(0, Math.min(3, Math.round(parsed.hwAcceleration)))
          : DEFAULT_DISPLAY_SETTINGS.hwAcceleration,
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

export function resolveFontFamilyCss(fontName: string): string {
  switch (fontName) {
    case 'MS Sans Serif':
      return 'var(--w95-font)'
    case 'Gulim':
      return '"Limgul12", Gulim, "굴림", sans-serif'
    case 'Dotum':
      return 'Dotum, "돋움", "Limgul12", sans-serif'
    case 'Times New Roman':
      return '"Times New Roman", Times, serif'
    case 'Courier New':
      return '"Courier New", Courier, monospace'
    default:
      return `"${fontName}", var(--w95-font)`
  }
}

export function ptToWin95Px(pt: number): number {
  return Math.round(pt * (96 / 72))
}

export function applyDisplaySettingsToDocument(settings: DisplaySettings): void {
  const tokens = resolveThemeTokens(settings)
  const root = document.documentElement

  root.style.setProperty('--w95-desktop', tokens.desktop)
  root.style.setProperty('--w95-face', tokens.face)
  root.style.setProperty('--w95-light', tokens.light)
  root.style.setProperty('--w95-highlight', tokens.highlight)
  root.style.setProperty('--w95-shadow', tokens.shadow)
  root.style.setProperty('--w95-dark', tokens.dark)
  root.style.setProperty('--w95-title', tokens.title)
  root.style.setProperty('--w95-title-text', tokens.titleText)
  root.style.setProperty('--w95-title-inactive', tokens.titleInactive)
  root.style.setProperty('--w95-title-inactive-text', tokens.titleInactiveText)
  root.style.setProperty('--w95-window-bg', tokens.windowBg)
  root.style.setProperty('--w95-window-text', tokens.windowText)
  root.style.setProperty('--w95-menu-bg', tokens.menuBg)
  root.style.setProperty('--w95-menu-text', tokens.menuText)
  root.style.setProperty('--w95-selected-bg', tokens.selectedBg)
  root.style.setProperty('--w95-selected-text', tokens.selectedText)
  root.style.setProperty('--w95-titlebar-height', `${tokens.titlebarHeight}px`)
  root.style.setProperty('--w95-titlebar-font', resolveFontFamilyCss(tokens.titleFont))
  root.style.setProperty(
    '--w95-titlebar-font-size',
    tokens.titleFontSize === 8 ? 'var(--w95-font-size)' : `${ptToWin95Px(tokens.titleFontSize)}px`,
  )
  root.style.setProperty('--w95-titlebar-font-weight', tokens.titleFontBold ? 'bold' : 'normal')
  root.style.setProperty('--w95-titlebar-font-style', tokens.titleFontItalic ? 'italic' : 'normal')
  root.style.setProperty('--w95-font-size', settings.fontSize === 'large' ? '13px' : '11px')
  root.dataset.w95Scheme = settings.scheme
  root.dataset.w95FontSize = settings.fontSize
}

export function getWorkspaceBackgroundStyle(settings: DisplaySettings): CSSProperties {
  const tokens = resolveThemeTokens(settings)
  const baseColor = tokens.desktop
  const fg = tokens.dark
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

export const COLOR_PALETTE_OPTIONS: readonly ColorPaletteSetting[] = [
  '16',
  '256',
  'high-color',
  'true-color-24',
  'true-color-32',
]

export const DESKTOP_AREA_PRESETS: readonly { w: number; h: number }[] = [
  { w: 640, h: 480 },
  { w: 800, h: 600 },
  { w: 1024, h: 768 },
  { w: 1280, h: 1024 },
]
