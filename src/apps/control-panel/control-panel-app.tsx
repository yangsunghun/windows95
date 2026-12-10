import { useState } from 'react'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

type ControlPanelItem = {
  id: string
  labelKey: TranslationKey
  descKey: TranslationKey
  iconSrc: string
  targetAppId?: string
}

const ITEMS: ControlPanelItem[] = [
  {
    id: 'date-time',
    labelKey: 'cp.dateTime',
    descKey: 'cp.dateTimeDesc',
    iconSrc: '/icons/date-time.png',
  },
  {
    id: 'display',
    labelKey: 'cp.display',
    descKey: 'cp.displayDesc',
    iconSrc: '/icons/computer-display.png',
  },
  {
    id: 'keyboard',
    labelKey: 'cp.keyboard',
    descKey: 'cp.keyboardDesc',
    iconSrc: '/icons/keyboard.png',
  },
  {
    id: 'mouse',
    labelKey: 'cp.mouse',
    descKey: 'cp.mouseDesc',
    iconSrc: '/icons/mouse.png',
  },
  {
    id: 'network',
    labelKey: 'cp.network',
    descKey: 'cp.networkDesc',
    iconSrc: '/icons/network.png',
  },
  {
    id: 'regional-settings',
    labelKey: 'cp.regional',
    descKey: 'cp.regionalDesc',
    iconSrc: '/icons/regional.png',
    targetAppId: 'regional-settings',
  },
  {
    id: 'sounds',
    labelKey: 'cp.sounds',
    descKey: 'cp.soundsDesc',
    iconSrc: '/icons/computer-sounds.png',
  },
]

export function ControlPanelApp({ openApp }: AppWindowProps) {
  const { t } = useI18n()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selectedItem = ITEMS.find((item) => item.id === selectedId) ?? null

  return (
    <div className="w95-shell-app">
      <div className="w95-menubar">
        <span className="w95-menubar__item">{t('menu.file')}</span>
        <span className="w95-menubar__item">{t('menu.edit')}</span>
        <span className="w95-menubar__item">{t('menu.view')}</span>
        <span className="w95-menubar__item">{t('menu.help')}</span>
      </div>
      <div
        className="w95-explorer-view w95-bevel-in"
        onMouseDown={() => setSelectedId(null)}
        role="presentation"
      >
        <div className="w95-icon-grid">
          {ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`w95-grid-icon${selectedId === item.id ? ' w95-grid-icon--selected' : ''}`}
              onMouseDown={(e) => {
                e.stopPropagation()
                setSelectedId(item.id)
              }}
              onDoubleClick={() => {
                if (item.targetAppId) openApp(item.targetAppId)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && item.targetAppId) {
                  openApp(item.targetAppId)
                }
              }}
            >
              <img src={item.iconSrc} alt="" width={32} height={32} draggable={false} />
              <span>{t(item.labelKey)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="w95-statusbar">
        <div className="w95-statusbar__pane w95-tray">
          {selectedItem ? t(selectedItem.descKey) : t('status.objects', { count: ITEMS.length })}
        </div>
      </div>
    </div>
  )
}
