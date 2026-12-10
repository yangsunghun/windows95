import { useState } from 'react'

const ITEMS: { label: string; iconSrc: string }[] = [
  { label: 'Date/Time', iconSrc: '/icons/date-time.png' },
  { label: 'Display', iconSrc: '/icons/computer-display.png' },
  { label: 'Keyboard', iconSrc: '/icons/keyboard.png' },
  { label: 'Mouse', iconSrc: '/icons/mouse.png' },
  { label: 'Network', iconSrc: '/icons/network.png' },
  { label: 'Sounds', iconSrc: '/icons/computer-sounds.png' },
]

export function ControlPanelApp() {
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
