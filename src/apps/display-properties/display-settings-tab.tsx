import { useEffect, useRef } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Checkbox } from '../../components/win95-checkbox'
import { Win95Select } from '../../components/win95-select'
import { Win95Slider } from '../../components/win95-slider'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import {
  COLOR_PALETTE_OPTIONS,
  DESKTOP_AREA_PRESETS,
  FONT_SIZE_OPTIONS,
  type ColorPaletteSetting,
  type DisplaySettings,
} from '../../theme/display-settings'
import { CrtPreview } from './crt-preview'

const VGA_16_COLORS: readonly [number, number, number][] = [
  [0, 0, 0],
  [128, 0, 0],
  [0, 128, 0],
  [128, 128, 0],
  [0, 0, 128],
  [128, 0, 128],
  [0, 128, 128],
  [192, 192, 192],
  [128, 128, 128],
  [255, 0, 0],
  [0, 255, 0],
  [255, 255, 0],
  [0, 0, 255],
  [255, 0, 255],
  [0, 255, 255],
  [255, 255, 255],
]

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const

function hsvToRgb(hDeg: number): [number, number, number] {
  const h = ((hDeg % 360) + 360) % 360
  const c = 255
  const x = Math.round((1 - Math.abs(((h / 60) % 2) - 1)) * 255)
  if (h < 60) return [c, x, 0]
  if (h < 120) return [x, c, 0]
  if (h < 180) return [0, c, x]
  if (h < 240) return [0, x, c]
  if (h < 300) return [x, 0, c]
  return [c, 0, x]
}

function quantize6Levels(v: number, threshold: number): number {
  const scaled = (v / 255) * 5
  const base = Math.floor(scaled)
  const frac = scaled - base
  const idx = Math.min(5, base + (frac > threshold ? 1 : 0))
  return Math.round((idx * 255) / 5)
}

function PaletteSpectrumBar({ palette }: { palette: ColorPaletteSetting }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width
    const h = canvas.height
    const img = ctx.createImageData(w, h)
    const data = img.data

    if (palette === '16') {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = Math.min(15, Math.floor((x / w) * 16))
          const [r, g, b] = VGA_16_COLORS[idx]
          const off = (y * w + x) * 4
          data[off] = r
          data[off + 1] = g
          data[off + 2] = b
          data[off + 3] = 255
        }
      }
    } else {
      // Classic Win95 rainbow spectrum starting at blue (240 deg) -> magenta -> red -> yellow -> green -> cyan -> blue -> magenta -> red -> yellow
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const hue = 240 + (x / w) * 510
          let [r, g, b] = hsvToRgb(hue)

          if (palette === '256') {
            // Authentic Win95 256-color ordered Bayer dithering
            const threshold = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16
            r = quantize6Levels(r, threshold)
            g = quantize6Levels(g, threshold)
            b = quantize6Levels(b, threshold)
          } else if (palette === 'high-color') {
            // 16-bit RGB565 quantization
            r = (r >> 3) * 8
            g = (g >> 2) * 4
            b = (b >> 3) * 8
          }

          const off = (y * w + x) * 4
          data[off] = r
          data[off + 1] = g
          data[off + 2] = b
          data[off + 3] = 255
        }
      }
    }

    ctx.putImageData(img, 0, 0)
  }, [palette])

  return (
    <div className="w95-display-palette-strip w95-bevel-in" aria-hidden>
      <canvas
        ref={canvasRef}
        width={176}
        height={16}
        className="w95-display-palette-strip__canvas"
      />
    </div>
  )
}

type Props = {
  draft: DisplaySettings
  onChange: (patch: Partial<DisplaySettings>) => void
  onOpenAdvanced: () => void
}

const PALETTE_LABEL_KEYS: Record<ColorPaletteSetting, TranslationKey> = {
  '16': 'display.palette16',
  '256': 'display.palette256',
  'high-color': 'display.paletteHighColor',
  'true-color-24': 'display.paletteTrueColor24',
  'true-color-32': 'display.paletteTrueColor32',
}

const FONT_SIZE_LABEL_KEYS = {
  small: 'display.fontSize.small',
  large: 'display.fontSize.large',
} as const

export function DisplaySettingsTab({ draft, onChange, onOpenAdvanced }: Props) {
  const { t, locale } = useI18n()

  const foundIndex = DESKTOP_AREA_PRESETS.findIndex(
    (p) => p.w === draft.desktopWidth && p.h === draft.desktopHeight,
  )
  const areaIndex = foundIndex >= 0 ? foundIndex : 2

  const pixelLabel =
    locale === 'ko'
      ? `${draft.desktopWidth} × ${draft.desktopHeight} 픽셀`
      : `${draft.desktopWidth} by ${draft.desktopHeight} pixels`

  const dpiLabel =
    draft.fontSize === 'large'
      ? t('display.fontSizeDpiLarge')
      : t('display.fontSizeDpiSmall')

  return (
    <div className="w95-display-settings-tab">
      <CrtPreview settings={draft} variant="settings" />

      <div className="w95-display-settings-split">
        <fieldset className="w95-fieldset">
          <legend>{t('display.colorPaletteLegend')}</legend>
          <Win95Select
            id="w95-color-palette"
            aria-label={t('display.colorPaletteLegend')}
            value={draft.colorPalette}
            width="100%"
            options={COLOR_PALETTE_OPTIONS.map((id) => ({
              value: id,
              label: t(PALETTE_LABEL_KEYS[id]),
            }))}
            onChange={(colorPalette) => onChange({ colorPalette })}
          />
          <PaletteSpectrumBar palette={draft.colorPalette} />
        </fieldset>

        <fieldset className="w95-fieldset">
          <legend>{t('display.desktopAreaLegend')}</legend>
          <div className="w95-display-area-slider">
            <span className="w95-display-area-slider__label">{t('display.desktopAreaLess')}</span>
            <div className="w95-display-area-slider__col">
              <Win95Slider
                min={0}
                max={DESKTOP_AREA_PRESETS.length - 1}
                step={1}
                value={areaIndex}
                aria-label={t('display.desktopAreaLegend')}
                onChange={(idx) => {
                  const preset = DESKTOP_AREA_PRESETS[idx]
                  if (!preset) return
                  onChange({ desktopWidth: preset.w, desktopHeight: preset.h })
                }}
              />
              <p className="w95-display-area-slider__size">{pixelLabel}</p>
            </div>
            <span className="w95-display-area-slider__label">{t('display.desktopAreaMore')}</span>
          </div>
        </fieldset>
      </div>

      <fieldset className="w95-fieldset w95-display-fontsize-group">
        <legend>{t('display.fontSizeLegend')}</legend>
        <Win95Select
          id="w95-font-size"
          aria-label={t('display.fontSizeLegend')}
          value={draft.fontSize}
          width="100%"
          options={FONT_SIZE_OPTIONS.map((id) => ({
            value: id,
            label: t(FONT_SIZE_LABEL_KEYS[id]),
          }))}
          onChange={(fontSize) => onChange({ fontSize })}
        />
        <p className="w95-display-fontsize-dpi">{dpiLabel}</p>
      </fieldset>

      <div className="w95-display-settings-footer">
        <Win95Checkbox
          checked={draft.showTrayIcon}
          onChange={(showTrayIcon) => onChange({ showTrayIcon })}
        >
          {t('display.showTrayIcon')}
        </Win95Checkbox>
        <Win95Button className="w95-display-advanced-btn" onClick={onOpenAdvanced}>
          {t('display.advancedProperties')}
        </Win95Button>
      </div>
    </div>
  )
}
