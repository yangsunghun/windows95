import { useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95PropertySheet } from '../../components/win95-property-sheet'
import { useI18n } from '../../i18n/use-i18n'
import { clearRecentDocs, useRecentDocs } from '../../lib/recent-docs'
import { playSound } from '../../lib/sound-engine'
import {
  getTaskbarSettings,
  setTaskbarSettings,
  type TaskbarSettings,
} from '../../lib/taskbar-settings'
import type { AppWindowProps } from '../types'

type TaskbarTab = 'options' | 'programs'

export function TaskbarPropertiesApp({ close }: AppWindowProps) {
  const { t } = useI18n()
  const [tab, setTab] = useState<TaskbarTab>('options')
  const [saved, setSaved] = useState<TaskbarSettings>(getTaskbarSettings)
  const [draft, setDraft] = useState<TaskbarSettings>(saved)
  const recentDocs = useRecentDocs()

  const dirty =
    draft.alwaysOnTop !== saved.alwaysOnTop ||
    draft.autoHide !== saved.autoHide ||
    draft.smallStartIcons !== saved.smallStartIcons ||
    draft.showClock !== saved.showClock

  const applyChanges = () => {
    setTaskbarSettings(draft)
    setSaved(draft)
  }

  return (
    <Win95PropertySheet
      tabs={[
        { id: 'options', label: t('taskbarProps.tabOptions') },
        { id: 'programs', label: t('taskbarProps.tabPrograms') },
      ]}
      activeTab={tab}
      onTabChange={(next) => setTab(next as TaskbarTab)}
      onOk={() => {
        applyChanges()
        close()
      }}
      onCancel={close}
      onApply={applyChanges}
      applyDisabled={!dirty}
    >
      {tab === 'options' ? (
        <div className="w95-tb-tab">
          {/* Authentic Win95 mini taskbar preview box */}
          <div className="w95-tb-preview w95-bevel-in" aria-hidden="true">
            <div className="w95-tb-preview__win">
              <div className="w95-tb-preview__win-bar" />
            </div>
            <div
              className={`w95-tb-preview__menu${draft.smallStartIcons ? ' w95-tb-preview__menu--small' : ''}`}
            >
              <div className="w95-tb-preview__menu-row" />
              <div className="w95-tb-preview__menu-row" />
              <div className="w95-tb-preview__menu-row" />
            </div>
            <div
              className={`w95-tb-preview__bar${draft.autoHide ? ' w95-tb-preview__bar--hidden' : ''}${!draft.alwaysOnTop ? ' w95-tb-preview__bar--behind' : ''}`}
            >
              <span className="w95-tb-preview__start">Start</span>
              {draft.showClock && <span className="w95-tb-preview__clock">12:00 PM</span>}
            </div>
          </div>

          <div className="w95-tb-checks">
            <label className="w95-checkbox">
              <input
                type="checkbox"
                checked={draft.alwaysOnTop}
                onChange={(e) => setDraft((d) => ({ ...d, alwaysOnTop: e.target.checked }))}
              />
              <span>{t('taskbarProps.alwaysOnTop')}</span>
            </label>

            <label className="w95-checkbox">
              <input
                type="checkbox"
                checked={draft.autoHide}
                onChange={(e) => setDraft((d) => ({ ...d, autoHide: e.target.checked }))}
              />
              <span>{t('taskbarProps.autoHide')}</span>
            </label>

            <label className="w95-checkbox">
              <input
                type="checkbox"
                checked={draft.smallStartIcons}
                onChange={(e) => setDraft((d) => ({ ...d, smallStartIcons: e.target.checked }))}
              />
              <span>{t('taskbarProps.smallIcons')}</span>
            </label>

            <label className="w95-checkbox">
              <input
                type="checkbox"
                checked={draft.showClock}
                onChange={(e) => setDraft((d) => ({ ...d, showClock: e.target.checked }))}
              />
              <span>{t('taskbarProps.showClock')}</span>
            </label>
          </div>
        </div>
      ) : (
        <div className="w95-tb-tab">
          <fieldset className="w95-fieldset">
            <legend>{t('taskbarProps.docsGroup')}</legend>
            <div className="w95-tb-docs-row">
              <img src="/icons/folder-documents.png" alt="" width={32} height={32} draggable={false} />
              <p className="w95-mouse-desc">{t('taskbarProps.docsDesc')}</p>
            </div>
            <div className="w95-tb-docs-actions">
              <Win95Button
                disabled={recentDocs.length === 0}
                onClick={() => {
                  clearRecentDocs()
                  playSound('ding')
                }}
              >
                {t('taskbarProps.clearDocs')}
              </Win95Button>
            </div>
          </fieldset>
        </div>
      )}
    </Win95PropertySheet>
  )
}
