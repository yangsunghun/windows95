import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Listbox } from '../../components/win95-listbox'
import { Win95Select } from '../../components/win95-select'
import { Win95Tab, Win95TabBody, Win95Tabs } from '../../components/win95-tabs'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import { PATTERN_OPTIONS, PATTERN_ROW_MASKS } from '../../theme/desktop-patterns'
import {
  applyDisplaySettingsToDocument,
  COLOR_SCHEME_OPTIONS,
  COLOR_SCHEMES,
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
import { AppearancePreview } from './appearance-preview'
import { CrtPreview } from './crt-preview'
import { PATTERN_LABEL_KEYS, WALLPAPER_LABEL_KEYS } from './display-labels'
import { DisplaySettingsTab } from './display-settings-tab'
import { PatternEditorDialog } from './pattern-editor-dialog'

type TabId = 'background' | 'screensaver' | 'appearance' | 'settings'

const SCHEME_LABEL_KEYS: Record<ColorSchemeId, TranslationKey> = {
  standard: 'display.scheme.standard',
  desert: 'display.scheme.desert',
  dusk: 'display.scheme.dusk',
  'rainy-day': 'display.scheme.rainyDay',
  'high-contrast-black': 'display.scheme.highContrast',
}

const SAVER_LABEL_KEYS: Record<ScreensaverId, TranslationKey> = {
  none: 'display.saver.none',
  starfield: 'display.saver.starfield',
  'flying-windows': 'display.saver.flyingWindows',
  mystify: 'display.saver.mystify',
}

function timeoutParts(
  sec: number,
): { value: string; unitKey: 'display.waitMinutes' | 'display.waitSeconds' } {
  if (sec >= 60 && sec % 60 === 0) {
    return { value: String(sec / 60), unitKey: 'display.waitMinutes' }
  }
  return { value: String(sec), unitKey: 'display.waitSeconds' }
}

function settingsEqual(a: DisplaySettings, b: DisplaySettings): boolean {
  return (
    a.scheme === b.scheme &&
    a.pattern === b.pattern &&
    a.wallpaper === b.wallpaper &&
    a.wallpaperMode === b.wallpaperMode &&
    a.desktopColor === b.desktopColor &&
    a.customWallpaperUrl === b.customWallpaperUrl &&
    a.customWallpaperName === b.customWallpaperName &&
    JSON.stringify(a.customPatternRows) === JSON.stringify(b.customPatternRows) &&
    a.screensaver === b.screensaver &&
    a.screensaverTimeoutSec === b.screensaverTimeoutSec &&
    a.fontSize === b.fontSize &&
    a.colorPalette === b.colorPalette &&
    a.desktopWidth === b.desktopWidth &&
    a.desktopHeight === b.desktopHeight
  )
}

function patternRowsFor(draft: DisplaySettings): readonly number[] {
  if (draft.customPatternRows?.length === 8) return draft.customPatternRows
  if (draft.pattern === 'none') return PATTERN_ROW_MASKS.bricks
  return PATTERN_ROW_MASKS[draft.pattern]
}

export function DisplayPropertiesApp({ close, resize }: AppWindowProps) {
  const { locale, t } = useI18n()
  const { settings, commitSettings, previewScreensaver } = useDisplay()
  const [tab, setTab] = useState<TabId>('background')
  const [draft, setDraft] = useState<DisplaySettings>(() => ({ ...settings }))
  const timeoutIndex = SCREENSAVER_TIMEOUT_OPTIONS.findIndex((sec) => sec === draft.screensaverTimeoutSec)
  const stepScreensaverTimeout = (dir: -1 | 1) => {
    setDraft((prev) => {
      const current = SCREENSAVER_TIMEOUT_OPTIONS.findIndex((sec) => sec === prev.screensaverTimeoutSec)
      const index = current < 0 ? 0 : current
      const next = Math.min(SCREENSAVER_TIMEOUT_OPTIONS.length - 1, Math.max(0, index + dir))
      return { ...prev, screensaverTimeoutSec: SCREENSAVER_TIMEOUT_OPTIONS[next] }
    })
  }
  const [patternEditorOpen, setPatternEditorOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const lastGrowRef = useRef(0)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const windowEl = root.closest('.w95-window') as HTMLElement | null
    const panel = root.querySelector('.w95-display-props__panel') as HTMLElement | null
    if (!windowEl || !panel || panel.clientHeight === 0) return

    const style = getComputedStyle(panel)
    const sections = [...panel.children] as HTMLElement[]
    const saved = sections.map((section) => section.style.cssText)
    let tallest = 0
    const width =
      panel.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    for (const section of sections) {
      section.style.display = 'block'
      section.style.position = 'absolute'
      section.style.left = '0'
      section.style.top = '0'
      section.style.width = `${width}px`
      section.style.height = 'auto'
      tallest = Math.max(tallest, section.offsetHeight)
    }
    sections.forEach((section, index) => {
      section.style.cssText = saved[index] ?? ''
    })

    const pad = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
    const extra = Math.ceil(tallest + pad - panel.clientHeight)
    if (extra > 1 && extra !== lastGrowRef.current) {
      lastGrowRef.current = extra
      resize(windowEl.offsetWidth, windowEl.offsetHeight + extra)
      return
    }
    if (extra <= 1) lastGrowRef.current = 0
  }, [locale, resize])

  useEffect(() => {
    applyDisplaySettingsToDocument(draft)
  }, [draft])

  const dirty = !settingsEqual(draft, settings)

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

  const tokens = COLOR_SCHEMES[draft.scheme]

  const wallpaperListValue: WallpaperId | 'custom' = draft.customWallpaperUrl ? 'custom' : draft.wallpaper

  const wallpaperOptions = [
    ...WALLPAPER_OPTIONS.map((id) => ({
      value: id as WallpaperId | 'custom',
      label: t(WALLPAPER_LABEL_KEYS[id]),
    })),
    ...(draft.customWallpaperUrl && draft.customWallpaperName
      ? [{ value: 'custom' as const, label: draft.customWallpaperName }]
      : []),
  ]

  const handleWallpaperChange = (value: WallpaperId | 'custom') => {
    if (value === 'custom') return
    setDraft((prev) => {
      if (prev.customWallpaperUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(prev.customWallpaperUrl)
      }
      return {
        ...prev,
        wallpaper: value,
        customWallpaperUrl: undefined,
        customWallpaperName: undefined,
      }
    })
  }

  const handleBrowseWallpaper = () => {
    fileInputRef.current?.click()
  }

  const handleWallpaperFile = (file: File | undefined) => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setDraft((prev) => {
      if (prev.customWallpaperUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(prev.customWallpaperUrl)
      }
      return {
        ...prev,
        wallpaper: 'none',
        wallpaperMode: 'center',
        customWallpaperUrl: url,
        customWallpaperName: file.name,
      }
    })
  }

  const tabs: readonly [TabId, TranslationKey][] = [
    ['background', 'display.tabBackground'],
    ['screensaver', 'display.tabScreenSaver'],
    ['appearance', 'display.tabAppearance'],
    ['settings', 'display.tabSettings'],
  ]

  return (
    <div ref={rootRef} className="w95-props-dialog w95-display-props">
      <div className="w95-prop-sheet">
        <Win95Tabs value={tab} onChange={setTab}>
          {tabs.map(([id, labelKey]) => (
            <Win95Tab key={id} value={id}>
              {t(labelKey)}
            </Win95Tab>
          ))}
        </Win95Tabs>

        <Win95TabBody className="w95-display-props__panel w95-tab-panel">
        <div className="w95-display-bg-tab" style={{ display: tab === 'background' ? undefined : 'none' }}>
            <CrtPreview settings={draft} />
            <div className="w95-display-bg-tab__columns">
              <fieldset className="w95-fieldset">
                <legend>{t('display.patternList')}</legend>
                <div className="w95-display-bg-tab__stack">
                  <Win95Listbox
                    id="pattern"
                    aria-label={t('display.patternList')}
                    value={draft.pattern}
                    options={PATTERN_OPTIONS.map((id) => ({
                      value: id,
                      label: t(PATTERN_LABEL_KEYS[id]),
                    }))}
                    onChange={(pattern) =>
                      setDraft((prev) => ({
                        ...prev,
                        pattern,
                        customPatternRows:
                          pattern === 'none' ? undefined : prev.customPatternRows,
                      }))
                    }
                  />
                  <Win95Button
                    className="w95-display-bg-tab__secondary-btn"
                    disabled={draft.pattern === 'none' && !draft.customPatternRows}
                    onClick={() => setPatternEditorOpen(true)}
                  >
                    {t('display.editPattern')}
                  </Win95Button>
                </div>
              </fieldset>

              <fieldset className="w95-fieldset">
                <legend>{t('display.wallpaperList')}</legend>
                <div className="w95-display-bg-tab__stack">
                  <Win95Listbox
                    id="wallpaper"
                    aria-label={t('display.wallpaperList')}
                    value={wallpaperListValue}
                    options={wallpaperOptions}
                    onChange={handleWallpaperChange}
                  />
                  <Win95Button className="w95-display-bg-tab__secondary-btn" onClick={handleBrowseWallpaper}>
                    {t('display.browse')}
                  </Win95Button>
                  <fieldset className="w95-fieldset w95-display-bg-tab__display-group">
                    <legend>{t('display.displayOptions')}</legend>
                    <div className="w95-radio-group w95-radio-group--row">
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
                </div>
              </fieldset>
            </div>
          </div>

          <div className="w95-display-saver-tab" style={{ display: tab === 'screensaver' ? undefined : 'none' }}>
            <CrtPreview settings={draft} />
            <fieldset className="w95-fieldset w95-display-saver-tab__group">
              <legend>{t('display.screensaverList')}</legend>
              <div className="w95-display-saver-tab__rows">
              <div className="w95-display-saver-tab__row">
                <Win95Select
                  id="screensaver"
                  aria-label={t('display.screensaverList')}
                  className="w95-display-saver-tab__select"
                  width="100%"
                  value={draft.screensaver}
                  options={SCREENSAVER_OPTIONS.map((id) => ({
                    value: id,
                    label: t(SAVER_LABEL_KEYS[id]),
                  }))}
                  onChange={(screensaver) => setDraft((prev) => ({ ...prev, screensaver }))}
                />
                <Win95Button disabled>{t('display.settings')}</Win95Button>
                <Win95Button
                  disabled={draft.screensaver === 'none'}
                  onClick={() => previewScreensaver(draft.screensaver)}
                >
                  {t('display.preview')}
                </Win95Button>
              </div>
              <div className="w95-display-saver-tab__row">
                <label className="w95-checkbox w95-display-saver-tab__password">
                  <input type="checkbox" disabled />
                  <span>{t('display.passwordProtected')}</span>
                </label>
                <Win95Button disabled>{t('display.changePassword')}</Win95Button>
                <label className="w95-display-saver-tab__wait">
                  <span>{t('display.waitLabel')}</span>
                  <span className="w95-updown">
                    <input
                      className="w95-updown__value"
                      readOnly
                      value={timeoutParts(draft.screensaverTimeoutSec).value}
                      aria-label={t('display.waitLabel')}
                      onKeyDown={(e) => {
                        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
                        e.preventDefault()
                        stepScreensaverTimeout(e.key === 'ArrowUp' ? 1 : -1)
                      }}
                    />
                    <span className="w95-updown__spin">
                      <button
                        type="button"
                        aria-label={locale === 'ko' ? '대기 시간 늘리기' : 'Increase wait'}
                        disabled={timeoutIndex >= SCREENSAVER_TIMEOUT_OPTIONS.length - 1}
                        onClick={() => stepScreensaverTimeout(1)}
                      />
                      <button
                        type="button"
                        aria-label={locale === 'ko' ? '대기 시간 줄이기' : 'Decrease wait'}
                        disabled={timeoutIndex <= 0}
                        onClick={() => stepScreensaverTimeout(-1)}
                      />
                    </span>
                  </span>
                  <span>{t(timeoutParts(draft.screensaverTimeoutSec).unitKey)}</span>
                </label>
              </div>
              </div>
            </fieldset>
          </div>

          <div className="w95-display-appearance-tab" style={{ display: tab === 'appearance' ? undefined : 'none' }}>
            <AppearancePreview scheme={draft.scheme} />
            <fieldset className="w95-fieldset w95-fieldset--grow">
              <legend>{t('display.schemeList')}</legend>
              <Win95Listbox
                id="scheme"
                aria-label={t('display.schemeList')}
                value={draft.scheme}
                options={COLOR_SCHEME_OPTIONS.map((id) => ({
                  value: id,
                  label: t(SCHEME_LABEL_KEYS[id]),
                }))}
                onChange={setScheme}
              />
            </fieldset>
          </div>

          <div style={{ display: tab === 'settings' ? undefined : 'none' }}>
            <DisplaySettingsTab
              draft={draft}
              onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
            />
          </div>
        </Win95TabBody>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".bmp,image/bmp"
        className="w95-sr-only"
        onChange={(e) => {
          handleWallpaperFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />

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

      <PatternEditorDialog
        open={patternEditorOpen}
        initialRows={patternRowsFor(draft)}
        foreground={tokens.dark}
        background={draft.desktopColor}
        onCancel={() => setPatternEditorOpen(false)}
        onSave={(rows) => {
          setDraft((prev) => ({
            ...prev,
            customPatternRows: rows,
            pattern: prev.pattern === 'none' ? 'bricks' : prev.pattern,
          }))
          setPatternEditorOpen(false)
        }}
      />
    </div>
  )
}