import { useEffect, useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import {
  applyDisplaySettingsToDocument,
  COLOR_SCHEME_OPTIONS,
  COLOR_SCHEMES,
  DESKTOP_COLOR_PRESETS,
  SCREENSAVER_OPTIONS,
  SCREENSAVER_TIMEOUT_OPTIONS,
  WALLPAPER_OPTIONS,
  type ColorSchemeId,
  type DisplaySettings,
  type ScreensaverId,
  type WallpaperId,
} from '../../theme/display-settings'
import { useDisplay } from '../../theme/use-display'
import type { AppWindowProps } from '../types'
import { CrtPreview } from './crt-preview'

type TabId = 'background' | 'screensaver' | 'appearance'

const SCHEME_LABEL_KEYS: Record<ColorSchemeId, TranslationKey> = {
  standard: 'display.scheme.standard',
  desert: 'display.scheme.desert',
  dusk: 'display.scheme.dusk',
  'rainy-day': 'display.scheme.rainyDay',
  'high-contrast-black': 'display.scheme.highContrast',
}

const WALLPAPER_LABEL_KEYS: Record<WallpaperId, TranslationKey> = {
  none: 'display.wallpaper.none',
  clouds: 'display.wallpaper.clouds',
  tiles: 'display.wallpaper.tiles',
  bricks: 'display.wallpaper.bricks',
  waves: 'display.wallpaper.waves',
}

const SAVER_LABEL_KEYS: Record<ScreensaverId, TranslationKey> = {
  none: 'display.saver.none',
  starfield: 'display.saver.starfield',
  'flying-windows': 'display.saver.flyingWindows',
  mystify: 'display.saver.mystify',
}

function formatTimeoutLabel(sec: number, locale: 'en' | 'ko'): string {
  if (sec < 60) {
    return locale === 'ko' ? `${sec}초` : `${sec} sec`
  }
  const min = sec / 60
  return locale === 'ko' ? `${min}분` : `${min} min`
}

export function DisplayPropertiesApp({ close }: AppWindowProps) {
  const { locale, t } = useI18n()
  const { settings, commitSettings, previewScreensaver } = useDisplay()
  const [tab, setTab] = useState<TabId>('background')
  const [draft, setDraft] = useState<DisplaySettings>(() => ({ ...settings }))

  useEffect(() => {
    applyDisplaySettingsToDocument(draft)
  }, [draft])

  const dirty =
    draft.scheme !== settings.scheme ||
    draft.wallpaper !== settings.wallpaper ||
    draft.wallpaperMode !== settings.wallpaperMode ||
    draft.desktopColor !== settings.desktopColor ||
    draft.screensaver !== settings.screensaver ||
    draft.screensaverTimeoutSec !== settings.screensaverTimeoutSec

  const revertAndClose = () => {
    applyDisplaySettingsToDocument(settings)
    close()
  }

  const applyChanges = () => {
    commitSettings({ ...draft })
  }

  const setScheme = (scheme: ColorSchemeId) => {
    setDraft((prev) => ({
      ...prev,
      scheme,
      desktopColor: COLOR_SCHEMES[scheme].desktop,
    }))
  }

  return (
    <div className="w95-props-dialog w95-display-props">
      <CrtPreview settings={draft} />

      <div className="w95-tabs" role="tablist">
        {(
          [
            ['background', 'display.tabBackground'],
            ['screensaver', 'display.tabScreenSaver'],
            ['appearance', 'display.tabAppearance'],
          ] as const
        ).map(([id, labelKey]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`w95-tab${tab === id ? ' w95-tab--active' : ''}`}
            onClick={() => setTab(id)}
          >
            {t(labelKey)}
          </button>
        ))}
      </div>

      <div className="w95-tab-panel w95-window-frame">
        {tab === 'background' ? (
          <>
            <fieldset className="w95-fieldset">
              <legend>{t('display.wallpaperList')}</legend>
              <div className="w95-display-list" role="listbox" aria-label={t('display.wallpaperList')}>
                {WALLPAPER_OPTIONS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="option"
                    aria-selected={draft.wallpaper === id}
                    className={`w95-display-list__item${draft.wallpaper === id ? ' w95-display-list__item--active' : ''}`}
                    onClick={() => setDraft((prev) => ({ ...prev, wallpaper: id }))}
                  >
                    {t(WALLPAPER_LABEL_KEYS[id])}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="w95-fieldset">
              <legend>{t('display.displayOptions')}</legend>
              <div className="w95-radio-group">
                <label className="w95-radio">
                  <input
                    type="radio"
                    name="w95-wallpaper-mode"
                    checked={draft.wallpaperMode === 'tile'}
                    onChange={() => setDraft((prev) => ({ ...prev, wallpaperMode: 'tile' }))}
                  />
                  <span>{t('display.wallpaperTile')}</span>
                </label>
                <label className="w95-radio">
                  <input
                    type="radio"
                    name="w95-wallpaper-mode"
                    checked={draft.wallpaperMode === 'center'}
                    onChange={() => setDraft((prev) => ({ ...prev, wallpaperMode: 'center' }))}
                  />
                  <span>{t('display.wallpaperCenter')}</span>
                </label>
              </div>
            </fieldset>

            <fieldset className="w95-fieldset">
              <legend>{t('display.desktopColor')}</legend>
              <div className="w95-display-colors">
                {DESKTOP_COLOR_PRESETS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w95-display-colors__swatch${draft.desktopColor === color ? ' w95-display-colors__swatch--active' : ''}`}
                    style={{ backgroundColor: color }}
                    title={color}
                    aria-label={color}
                    onClick={() => setDraft((prev) => ({ ...prev, desktopColor: color }))}
                  />
                ))}
                <label className="w95-display-colors__custom">
                  <span>{t('display.customColor')}</span>
                  <input
                    type="color"
                    value={draft.desktopColor}
                    onChange={(e) => setDraft((prev) => ({ ...prev, desktopColor: e.target.value }))}
                  />
                </label>
              </div>
            </fieldset>
          </>
        ) : null}

        {tab === 'screensaver' ? (
          <>
            <fieldset className="w95-fieldset">
              <legend>{t('display.screensaverList')}</legend>
              <div className="w95-display-list" role="listbox" aria-label={t('display.screensaverList')}>
                {SCREENSAVER_OPTIONS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="option"
                    aria-selected={draft.screensaver === id}
                    className={`w95-display-list__item${draft.screensaver === id ? ' w95-display-list__item--active' : ''}`}
                    onClick={() => setDraft((prev) => ({ ...prev, screensaver: id }))}
                  >
                    {t(SAVER_LABEL_KEYS[id])}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="w95-fieldset">
              <legend>{t('display.waitLabel')}</legend>
              <select
                className="w95-wp-select"
                value={draft.screensaverTimeoutSec}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    screensaverTimeoutSec: Number(e.target.value),
                  }))
                }
              >
                {SCREENSAVER_TIMEOUT_OPTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {formatTimeoutLabel(sec, locale)}
                  </option>
                ))}
              </select>
            </fieldset>

            <div className="w95-display-preview-row">
              <Win95Button
                disabled={draft.screensaver === 'none'}
                onClick={() => previewScreensaver(draft.screensaver)}
              >
                {t('display.preview')}
              </Win95Button>
              <p className="w95-display-hint">{t('display.screensaverHint')}</p>
            </div>
          </>
        ) : null}

        {tab === 'appearance' ? (
          <fieldset className="w95-fieldset w95-fieldset--grow">
            <legend>{t('display.schemeList')}</legend>
            <div className="w95-display-list" role="listbox" aria-label={t('display.schemeList')}>
              {COLOR_SCHEME_OPTIONS.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="option"
                  aria-selected={draft.scheme === id}
                  className={`w95-display-list__item${draft.scheme === id ? ' w95-display-list__item--active' : ''}`}
                  onClick={() => setScheme(id)}
                >
                  {t(SCHEME_LABEL_KEYS[id])}
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}
      </div>

      <div className="w95-props-actions">
        <Win95Button
          className="w95-btn--default"
          onClick={() => {
            applyChanges()
            close()
          }}
        >
          {t('common.ok')}
        </Win95Button>
        <Win95Button onClick={revertAndClose}>{t('common.cancel')}</Win95Button>
        <Win95Button disabled={!dirty} onClick={applyChanges}>
          {t('common.apply')}
        </Win95Button>
      </div>
    </div>
  )
}