import { useState } from 'react'
import type { AppWindowProps } from '../types'

const ITEMS: { label: string; iconSrc: string; targetAppId?: string }[] = [
  { label: '3½ Floppy (A:)', iconSrc: '/icons/diskette.png' },
  { label: '(C:)', iconSrc: '/icons/disk.png' },
  { label: 'Control Panel', iconSrc: '/icons/control-panel.png', targetAppId: 'control-panel' },
  { label: 'Printers', iconSrc: '/icons/folder-printers.png' },
]

export function ComputerApp({ openApp }: AppWindowProps) {
  const [selected, setSelected] = useState<string | null>(null)

  return (
    <div className="w95-shell-app">
      <div className="w95-menubar">
        <span className="w95-menubar__item">
          <u>F</u>ile
        </span>
        <span className="w95-menubar__item">
          <u>E</u>dit
        </span>
        <span className="w95-menubar__item">
          <u>V</u>iew
        </span>
        <span className="w95-menubar__item">
          <u>H</u>elp
        </span>
      </div>
      <div
        className="w95-explorer-view w95-bevel-in"
        onMouseDown={() => setSelected(null)}
        role="presentation"
      >
        <div className="w95-icon-grid">
          {ITEMS.map((item) => (
            <button
              key={item.label}
              type="button"
              className={`w95-grid-icon${selected === item.label ? ' w95-grid-icon--selected' : ''}`}
              onMouseDown={(e) => {
                e.stopPropagation()
                setSelected(item.label)
              }}
              onDoubleClick={() => {
                if (item.targetAppId) openApp(item.targetAppId)
              }}
            >
              <img src={item.iconSrc} alt="" width={32} height={32} draggable={false} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="w95-statusbar">
        <div className="w95-statusbar__pane w95-tray">{ITEMS.length} object(s)</div>
      </div>
    </div>
  )
}
