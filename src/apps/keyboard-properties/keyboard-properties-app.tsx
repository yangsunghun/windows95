import { useEffect, useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95PropertySheet } from '../../components/win95-property-sheet'
import { Win95Slider } from '../../components/win95-slider'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

type KeyboardTab = 'speed' | 'language'

type KeyboardSettings = {
  repeatDelay: number // 0 (long) .. 3 (short)
  repeatRate: number // 0 (slow) .. 31 (fast)
  blinkRate: number // 0 (none) .. 10 (fast)
  showIndicator: boolean
}

const STORAGE_KEY = 'w95.keyboard.v1'

const DEFAULT_KB: KeyboardSettings = {
  repeatDelay: 2,
  repeatRate: 22,
  blinkRate: 6,
  showIndicator: true,
}

function loadKb(): KeyboardSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_KB
    const p = JSON.parse(raw) as Partial<KeyboardSettings>
    return {
      repeatDelay:
        typeof p.repeatDelay === 'number' ? Math.max(0, Math.min(3, Math.round(p.repeatDelay))) : 2,
      repeatRate:
        typeof p.repeatRate === 'number' ? Math.max(0, Math.min(31, Math.round(p.repeatRate))) : 22,
      blinkRate:
        typeof p.blinkRate === 'number' ? Math.max(0, Math.min(10, Math.round(p.blinkRate))) : 6,
      showIndicator: typeof p.showIndicator === 'boolean' ? p.showIndicator : true,
    }
  } catch {
    return DEFAULT_KB
  }
}

function saveKb(next: KeyboardSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
}

export function KeyboardPropertiesApp({ close, openApp }: AppWindowProps) {
  const { locale, t } = useI18n()
  const [tab, setTab] = useState<KeyboardTab>('speed')
  const [saved, setSaved] = useState<KeyboardSettings>(loadKb)
  const [draft, setDraft] = useState<KeyboardSettings>(saved)
  const [testText, setTestText] = useState('')
  const [cursorOn, setCursorOn] = useState(true)

  const dirty =
    draft.repeatDelay !== saved.repeatDelay ||
    draft.repeatRate !== saved.repeatRate ||
    draft.blinkRate !== saved.blinkRate ||
    draft.showIndicator !== saved.showIndicator

  useEffect(() => {
    if (draft.blinkRate === 0) return
    const intervalMs = Math.max(180, 1050 - draft.blinkRate * 85)
    const id = window.setInterval(() => {
      setCursorOn((v) => !v)
    }, intervalMs)
    return () => window.clearInterval(id)
  }, [draft.blinkRate])

  const applyChanges = () => {
    saveKb(draft)
    setSaved(draft)
  }

  return (
    <Win95PropertySheet
      tabs={[
        { id: 'speed', label: t('kb.tabSpeed') },
        { id: 'language', label: t('kb.tabLanguage') },
      ]}
      activeTab={tab}
      onTabChange={(next) => setTab(next as KeyboardTab)}
      onOk={() => {
        applyChanges()
        close()
      }}
      onCancel={close}
      onApply={applyChanges}
      applyDisabled={!dirty}
    >
      {tab === 'speed' ? (
        <div className="w95-kb-tab">
          <fieldset className="w95-fieldset">
            <legend>{t('kb.repeatGroup')}</legend>

            <div className="w95-kb-slider-block">
              <div className="w95-kb-label">{t('kb.repeatDelay')}</div>
              <div className="w95-mouse-slider-labels">
                <span>{t('kb.long')}</span>
                <span>{t('kb.short')}</span>
              </div>
              <Win95Slider
                min={0}
                max={3}
                step={1}
                value={draft.repeatDelay}
                aria-label={t('kb.repeatDelay')}
                onChange={(v) => setDraft((d) => ({ ...d, repeatDelay: v }))}
              />
            </div>

            <div className="w95-kb-slider-block">
              <div className="w95-kb-label">{t('kb.repeatRate')}</div>
              <div className="w95-mouse-slider-labels">
                <span>{t('mouse.slow')}</span>
                <span>{t('mouse.fast')}</span>
              </div>
              <Win95Slider
                min={0}
                max={31}
                step={1}
                value={draft.repeatRate}
                aria-label={t('kb.repeatRate')}
                onChange={(v) => setDraft((d) => ({ ...d, repeatRate: v }))}
              />
            </div>

            <div className="w95-kb-test-row">
              <label htmlFor="w95-kb-test" className="w95-kb-label">
                {t('kb.testPrompt')}
              </label>
              <input
                id="w95-kb-test"
                type="text"
                className="w95-input w95-bevel-in"
                value={testText}
                onChange={(e) => setTestText(e.target.value)}
              />
            </div>
          </fieldset>

          <fieldset className="w95-fieldset">
            <legend>{t('kb.blinkGroup')}</legend>
            <div className="w95-kb-blink-row">
              <div className="w95-kb-blink-preview w95-bevel-in" aria-hidden="true">
                <span
                  className="w95-kb-caret"
                  style={{ opacity: draft.blinkRate === 0 || cursorOn ? 1 : 0 }}
                />
              </div>
              <div className="w95-mouse-slider-col">
                <div className="w95-mouse-slider-labels">
                  <span>{t('kb.none')}</span>
                  <span>{t('mouse.fast')}</span>
                </div>
                <Win95Slider
                  min={0}
                  max={10}
                  step={1}
                  value={draft.blinkRate}
                  aria-label={t('kb.blinkGroup')}
                  onChange={(v) => setDraft((d) => ({ ...d, blinkRate: v }))}
                />
              </div>
            </div>
          </fieldset>
        </div>
      ) : (
        <div className="w95-kb-tab">
          <fieldset className="w95-fieldset">
            <legend>{t('kb.langGroup')}</legend>
            <div className="w95-kb-lang-list w95-bevel-in">
              <div className={`w95-kb-lang-row${locale === 'ko' ? ' w95-kb-lang-row--active' : ''}`}>
                <span>한국어 (KO)</span>
                <span>한글 2벌식 (103/106키)</span>
              </div>
              <div className={`w95-kb-lang-row${locale === 'en' ? ' w95-kb-lang-row--active' : ''}`}>
                <span>English (EN)</span>
                <span>United States 101</span>
              </div>
            </div>
            <p className="w95-mouse-hint">{t('kb.langHint')}</p>
            <div className="w95-kb-lang-actions">
              <Win95Button onClick={() => openApp('regional-settings')}>
                {t('kb.openRegional')}
              </Win95Button>
            </div>
          </fieldset>

          <label className="w95-checkbox">
            <input
              type="checkbox"
              checked={draft.showIndicator}
              onChange={(e) => setDraft((d) => ({ ...d, showIndicator: e.target.checked }))}
            />
            <span>{t('kb.enableIndicator')}</span>
          </label>
        </div>
      )}
    </Win95PropertySheet>
  )
}
