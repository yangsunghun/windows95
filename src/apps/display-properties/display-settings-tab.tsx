import { Win95Button } from '../../components/win95-button'
import { Win95Select } from '../../components/win95-select'
import { useI18n } from '../../i18n/use-i18n'
import {
  COLOR_PALETTE_OPTIONS,
  DESKTOP_AREA_PRESETS,
  FONT_SIZE_OPTIONS,
  type DisplaySettings,
} from '../../theme/display-settings'
import { CrtPreview } from './crt-preview'

const VGA_16_COLORS = [
  '#000000',
  '#800000',
  '#008000',
  '#808000',
  '#000080',
  '#800080',
  '#008080',
  '#c0c0c0',
  '#808080',
  '#ff0000',
  '#00ff00',
  '#ffff00',
  '#0000ff',
  '#ff00ff',
  '#00ffff',
  '#ffffff',
] as const

type Props = {
  draft: DisplaySettings
  onChange: (patch: Partial<DisplaySettings>) => void
}

const PALETTE_LABEL_KEYS = {
  '16': 'display.palette16',
  '256': 'display.palette256',
  'high-color': 'display.paletteHighColor',
} as const

const FONT_SIZE_LABEL_KEYS = {
  small: 'display.fontSize.small',
  large: 'display.fontSize.large',
} as const

export function DisplaySettingsTab({ draft, onChange }: Props) {
  const { t, locale } = useI18n()

  const areaIndex = Math.max(
    0,
    DESKTOP_AREA_PRESETS.findIndex(
      (p) => p.w === draft.desktopWidth && p.h === draft.desktopHeight,
    ),
  )

  const pixelLabel =
    locale === 'ko'
      ? `${draft.desktopWidth} × ${draft.desktopHeight} 픽셀`
      : `${draft.desktopWidth} by ${draft.desktopHeight} pixels`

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
          <div className="w95-display-palette-strip" aria-hidden>
            {VGA_16_COLORS.map((color) => (
              <span key={color} className="w95-display-palette-strip__swatch" style={{ backgroundColor: color }} />
            ))}
          </div>
        </fieldset>

        <fieldset className="w95-fieldset">
          <legend>{t('display.desktopAreaLegend')}</legend>
          <div className="w95-display-area-slider">
            <span className="w95-display-area-slider__label">{t('display.desktopAreaLess')}</span>
            <div className="w95-display-area-slider__col">
              <input
                type="range"
                className="w95-trackbar"
                min={0}
                max={DESKTOP_AREA_PRESETS.length - 1}
                step={1}
                value={areaIndex}
                aria-label={t('display.desktopAreaLegend')}
                onChange={(e) => {
                  const preset = DESKTOP_AREA_PRESETS[Number(e.target.value)]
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

      <fieldset className="w95-fieldset">
        <legend>{t('display.fontSizeLegend')}</legend>
        <div className="w95-display-font-size-row">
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
          <Win95Button disabled>{t('display.customFont')}</Win95Button>
        </div>
      </fieldset>

      <Win95Button className="w95-display-change-type-btn" disabled>
        {t('display.changeDisplayType')}
      </Win95Button>
    </div>
  )
}