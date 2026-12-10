export type SwitcherItem = {
  windowId: string
  title: string
  iconSrc: string
}

type Props = {
  items: readonly SwitcherItem[]
  selectedIndex: number
  onSelect: (windowId: string) => void
}

export function WindowSwitcher({ items, selectedIndex, onSelect }: Props) {
  if (items.length === 0) return null
  const safeIndex = ((selectedIndex % items.length) + items.length) % items.length
  const active = items[safeIndex]

  return (
    <div className="w95-switcher-backdrop" role="presentation">
      <div
        className="w95-switcher w95-window-frame"
        role="dialog"
        aria-label="Task Switcher"
      >
        <div className="w95-switcher__icons">
          {items.map((item, idx) => (
            <button
              key={item.windowId}
              type="button"
              className={`w95-switcher__item${idx === safeIndex ? ' w95-switcher__item--active' : ''}`}
              onClick={() => onSelect(item.windowId)}
              title={item.title}
            >
              <img src={item.iconSrc} alt="" width={32} height={32} draggable={false} />
            </button>
          ))}
        </div>
        <div className="w95-switcher__label w95-tray">{active.title}</div>
      </div>
    </div>
  )
}
