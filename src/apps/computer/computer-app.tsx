import { useState } from 'react'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

const ITEMS: { labelKey: TranslationKey; iconSrc: string; targetAppId?: string }[] = [
  { labelKey: 'computer.floppy', iconSrc: '/icons/diskette.png' },
  { labelKey: 'computer.driveC', iconSrc: '/icons/disk.png' },
  {
    labelKey: 'computer.controlPanel',
    iconSrc: '/icons/control-panel.png',
    targetAppId: 'control-panel',
  },
  { labelKey: 'computer.printers', iconSrc: '/icons/folder-printers.png' },
]

export function ComputerApp({ openApp }: AppWindowProps) {
  const { t } = useI18n()
  const [selected, setSelected] = useState<TranslationKey | null>(null)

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
        onMouseDown={() => setSelected(null)}
        role="presentation"
      >
        <div className="w95-icon-grid">
          {ITEMS.map((item) => (
            <button
              key={item.labelKey}
              type="button"
              className={`w95-grid-icon${selected === item.labelKey ? ' w95-grid-icon--selected' : ''}`}
              onMouseDown={(e) => {
                e.stopPropagation()
                setSelected(item.labelKey)
              }}
              onDoubleClick={() => {
                if (item.targetAppId) openApp(item.targetAppId)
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
          {t('status.objects', { count: ITEMS.length })}
        </div>
      </div>
    </div>
  )
}
