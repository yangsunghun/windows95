import { useLayoutEffect, useRef, useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Checkbox } from '../../components/win95-checkbox'
import { Win95Listbox } from '../../components/win95-listbox'
import { Win95PropertySheet } from '../../components/win95-property-sheet'
import { Win95Radio } from '../../components/win95-radio'
import { Win95Select } from '../../components/win95-select'
import { Win95UpDown } from '../../components/win95-updown'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import { pulseBusy } from '../../lib/busy-cursor'
import { loadFlowerBoxSettings, saveFlowerBoxSettings } from '../../lib/flower-box-webgl'
import { loadMazeSettings, saveMazeSettings } from '../../lib/maze-3d-webgl'
import { PATTERN_OPTIONS, PATTERN_ROW_MASKS } from '../../theme/desktop-patterns'
import {
  applyDisplaySettingsToDocument,
  getBaseTokensForScheme,
  loadCustomColorSchemes,
  resolveThemeTokens,
  saveCustomColorSchemes,
  SCREENSAVER_OPTIONS,
  SCREENSAVER_TIMEOUT_OPTIONS,
  WALLPAPER_OPTIONS,
  type ColorSchemeId,
  type CustomColorScheme,
  type DisplaySettings,
  type ScreensaverId,
  type ThemeTokens,
  type WallpaperId,
} from '../../theme/display-settings'
import { useDisplay } from '../../theme/use-display'
import type { AppWindowProps } from '../types'
import { AdvancedDisplayDialog } from './advanced-display-dialog'
import { CrtPreview } from './crt-preview'
import { DisplayAppearanceTab } from './display-appearance-tab'
import { PATTERN_LABEL_KEYS, WALLPAPER_LABEL_KEYS } from './display-labels'
import { DisplaySettingsTab } from './display-settings-tab'
import { FlowerBoxSettingsDialog } from './flower-box-settings-dialog'
import { MazeSettingsDialog } from './maze-settings-dialog'
import { PatternEditorDialog } from './pattern-editor-dialog'

type TabId = 'background' | 'screensaver' | 'appearance' | 'settings'

const SAVER_LABEL_KEYS: Record<ScreensaverId, TranslationKey> = {
  none: 'display.saver.none',
  blank: 'display.saver.blank',
  starfield: 'display.saver.starfield',
  'flying-windows': 'display.saver.flyingWindows',
  mystify: 'display.saver.mystify',
  bezier: 'display.saver.bezier',
  marquee: 'display.saver.marquee',
  'pipes-3d': 'display.saver.pipes3d',
  'flower-box': 'display.saver.flowerBox',
  'maze-3d': 'display.saver.maze3d',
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
    JSON.stringify(a.appearanceOverrides ?? null) === JSON.stringify(b.appearanceOverrides ?? null) &&
    a.customWallpaperUrl === b.customWallpaperUrl &&
    a.customWallpaperName === b.customWallpaperName &&
    JSON.stringify(a.customPatternRows) === JSON.stringify(b.customPatternRows) &&
    a.screensaver === b.screensaver &&
    a.screensaverTimeoutSec === b.screensaverTimeoutSec &&
    a.fontSize === b.fontSize &&
    a.colorPalette === b.colorPalette &&
    a.desktopWidth === b.desktopWidth &&
    a.desktopHeight === b.desktopHeight &&
    a.showTrayIcon === b.showTrayIcon &&
    a.refreshRate === b.refreshRate &&
    a.hwAcceleration === b.hwAcceleration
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
  const [customSchemes, setCustomSchemes] = useState<CustomColorScheme[]>(() =>
    loadCustomColorSchemes(),
  )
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
  const [flowerBoxSetupOpen, setFlowerBoxSetupOpen] = useState(false)
  const [mazeSetupOpen, setMazeSetupOpen] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [saverRevision, setSaverRevision] = useState(0)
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

  const dirty = !settingsEqual(draft, settings)

  const revertAndClose = () => {
    applyDisplaySettingsToDocument(settings)
    close()
  }

  const applyChanges = () => {
    pulseBusy('wait', 320)
    commitSettings({ ...draft })
  }

  const setScheme = (scheme: ColorSchemeId) => {
    const base = getBaseTokensForScheme(scheme, customSchemes)
    setDraft((prev) => ({
      ...prev,
      scheme,
      desktopColor: base.desktop,
      appearanceOverrides: undefined,
    }))
  }

  const patchAppearanceTokens = (patch: Partial<ThemeTokens>) => {
    setDraft((prev) => {
      const nextOverrides: Partial<ThemeTokens> = {
        ...prev.appearanceOverrides,
        ...patch,
      }
      return {
        ...prev,
        desktopColor: patch.desktop ?? prev.desktopColor,
        appearanceOverrides: nextOverrides,
      }
    })
  }

  const handleSaveCustomScheme = (name: string, savedTokens: ThemeTokens) => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9가-힣]+/g, '-')
      .replace(/^-|-$/g, '')
    const existingByName = customSchemes.find((s) => s.name.toLowerCase() === name.toLowerCase())
    const id: `custom:${string}` =
      existingByName?.id ?? `custom:${slug || 'scheme'}-${Date.now().toString(36)}`
    const nextList = existingByName
      ? customSchemes.map((s) => (s.id === id ? { id, name, tokens: { ...savedTokens } } : s))
      : [...customSchemes, { id, name, tokens: { ...savedTokens } }]
    setCustomSchemes(nextList)
    saveCustomColorSchemes(nextList)
    setDraft((prev) => ({
      ...prev,
      scheme: id,
      desktopColor: savedTokens.desktop,
      appearanceOverrides: undefined,
    }))
  }

  const handleDeleteCustomScheme = (schemeId: `custom:${string}`) => {
    const nextList = customSchemes.filter((s) => s.id !== schemeId)
    setCustomSchemes(nextList)
    saveCustomColorSchemes(nextList)
    if (draft.scheme === schemeId) {
      const base = getBaseTokensForScheme('standard', nextList)
      setDraft((prev) => ({
        ...prev,
        scheme: 'standard',
        desktopColor: base.desktop,
        appearanceOverrides: undefined,
      }))
    }
  }

  const tokens = resolveThemeTokens(draft, customSchemes)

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
    <Win95PropertySheet
      rootRef={rootRef}
      className="w95-display-props"
      bodyClassName="w95-display-props__panel w95-tab-panel"
      tabs={tabs.map(([id, labelKey]) => ({ id, label: t(labelKey) }))}
      activeTab={tab}
      onTabChange={setTab}
      onOk={() => {
        applyChanges()
        close()
      }}
      onCancel={revertAndClose}
      onApply={applyChanges}
      applyDisabled={!dirty}
      afterSheet={
        <>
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
          {flowerBoxSetupOpen && (
            <FlowerBoxSettingsDialog
              open={flowerBoxSetupOpen}
              initial={loadFlowerBoxSettings()}
              onCancel={() => setFlowerBoxSetupOpen(false)}
              onSave={(next) => {
                saveFlowerBoxSettings(next)
                setFlowerBoxSetupOpen(false)
                setSaverRevision((n) => n + 1)
              }}
            />
          )}
          {mazeSetupOpen && (
            <MazeSettingsDialog
              open={mazeSetupOpen}
              initial={loadMazeSettings()}
              onCancel={() => setMazeSetupOpen(false)}
              onSave={(next) => {
                saveMazeSettings(next)
                setMazeSetupOpen(false)
                setSaverRevision((n) => n + 1)
              }}
            />
          )}
          {advancedOpen && (
            <AdvancedDisplayDialog
              open={advancedOpen}
              refreshRate={draft.refreshRate}
              hwAcceleration={draft.hwAcceleration}
              onCancel={() => setAdvancedOpen(false)}
              onSave={(patch) => {
                setDraft((prev) => ({ ...prev, ...patch }))
                setAdvancedOpen(false)
              }}
            />
          )}
        </>
      }
    >
      <div className="w95-display-bg-tab" style={{ display: tab === 'background' ? undefined : 'none' }}>
        <CrtPreview settings={draft} />
        <div className="w95-display-bg-tab__columns">
          <fieldset className="w95-fieldset">
            <legend>{t('display.patternList')}</legend>
            <div className="w95-display-bg-tab__stack">
              <Win95Listbox
                id="pattern"
                className="w95-display-listbox"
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
                className="w95-display-listbox"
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
                  <Win95Radio
                    name="w95-wallpaper-mode"
                    checked={draft.wallpaperMode === 'tile'}
                    onChange={() => setDraft((prev) => ({ ...prev, wallpaperMode: 'tile' }))}
                  >
                    {t('display.wallpaperTile')}
                  </Win95Radio>
                  <Win95Radio
                    name="w95-wallpaper-mode"
                    checked={draft.wallpaperMode === 'center'}
                    onChange={() => setDraft((prev) => ({ ...prev, wallpaperMode: 'center' }))}
                  >
                    {t('display.wallpaperCenter')}
                  </Win95Radio>
                </div>
              </fieldset>
            </div>
          </fieldset>
        </div>
      </div>

      <div className="w95-display-saver-tab" style={{ display: tab === 'screensaver' ? undefined : 'none' }}>
        <CrtPreview
          settings={draft}
          variant="screensaver"
          active={tab === 'screensaver'}
          saverRevision={saverRevision}
        />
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
              <Win95Button
                disabled={draft.screensaver !== 'flower-box' && draft.screensaver !== 'maze-3d'}
                onClick={() => {
                  if (draft.screensaver === 'flower-box') setFlowerBoxSetupOpen(true)
                  else if (draft.screensaver === 'maze-3d') setMazeSetupOpen(true)
                }}
              >
                {t('display.settings')}
              </Win95Button>
              <Win95Button
                disabled={draft.screensaver === 'none'}
                onClick={() => previewScreensaver(draft.screensaver)}
              >
                {t('display.preview')}
              </Win95Button>
            </div>
            <div className="w95-display-saver-tab__row">
              <Win95Checkbox className="w95-display-saver-tab__password" disabled>
                {t('display.passwordProtected')}
              </Win95Checkbox>
              <Win95Button disabled>{t('display.changePassword')}</Win95Button>
              <div className="w95-display-saver-tab__wait">
                <span>{t('display.waitLabel')}</span>
                <Win95UpDown
                  aria-label={t('display.waitLabel')}
                  increaseLabel={locale === 'ko' ? '대기 시간 늘리기' : 'Increase wait'}
                  decreaseLabel={locale === 'ko' ? '대기 시간 줄이기' : 'Decrease wait'}
                  value={timeoutParts(draft.screensaverTimeoutSec).value}
                  canIncrement={timeoutIndex < SCREENSAVER_TIMEOUT_OPTIONS.length - 1}
                  canDecrement={timeoutIndex > 0}
                  onIncrement={() => stepScreensaverTimeout(1)}
                  onDecrement={() => stepScreensaverTimeout(-1)}
                />
                <span>{t(timeoutParts(draft.screensaverTimeoutSec).unitKey)}</span>
              </div>
            </div>
          </div>
        </fieldset>
      </div>

      <div style={{ display: tab === 'appearance' ? undefined : 'none' }}>
        <DisplayAppearanceTab
          draft={draft}
          customSchemes={customSchemes}
          onSelectScheme={setScheme}
          onPatchTokens={patchAppearanceTokens}
          onSaveCustomScheme={handleSaveCustomScheme}
          onDeleteCustomScheme={handleDeleteCustomScheme}
        />
      </div>

      <div style={{ display: tab === 'settings' ? undefined : 'none' }}>
        <DisplaySettingsTab
          draft={draft}
          onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
          onOpenAdvanced={() => setAdvancedOpen(true)}
        />
      </div>
    </Win95PropertySheet>
  )
}