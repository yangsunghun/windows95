type Props = {
  label: string
  iconSrc: string
  selected?: boolean
  onSelect: () => void
  onOpen: () => void
}

export function DesktopIcon({ label, iconSrc, selected, onSelect, onOpen }: Props) {
  return (
    <button
      type="button"
      className={`w95-desktop-icon${selected ? ' w95-desktop-icon--selected' : ''}`}
      onClick={onSelect}
      onDoubleClick={(e) => {
        e.preventDefault()
        onOpen()
      }}
    >
      <img src={iconSrc} alt="" width={32} height={32} draggable={false} />
      <span>{label}</span>
    </button>
  )
}