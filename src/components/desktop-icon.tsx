import type { MouseEvent, PointerEvent } from 'react'

type Props = {
  label: string
  iconSrc: string
  iconClassName?: string
  x: number
  y: number
  selected?: boolean
  onPointerDown: (event: PointerEvent<HTMLButtonElement>) => void
  onPointerMove: (event: PointerEvent<HTMLButtonElement>) => void
  onPointerUp: (event: PointerEvent<HTMLButtonElement>) => void
  onOpen: () => void
  onContextMenu: (event: MouseEvent<HTMLButtonElement>) => void
}

export function DesktopIcon({
  label,
  iconSrc,
  iconClassName,
  x,
  y,
  selected,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onOpen,
  onContextMenu,
}: Props) {
  return (
    <button
      type="button"
      className={`w95-desktop-icon${selected ? ' w95-desktop-icon--selected' : ''}`}
      style={{ left: x, top: y }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={(e) => {
        e.preventDefault()
        onOpen()
      }}
      onContextMenu={onContextMenu}
    >
      <img
        src={iconSrc}
        alt=""
        width={32}
        height={32}
        draggable={false}
        className={iconClassName}
      />
      <span>{label}</span>
    </button>
  )
}
