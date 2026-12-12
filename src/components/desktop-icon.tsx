import type { MouseEvent, PointerEvent } from 'react'

type Props = {
  label: string
  iconSrc: string
  iconClassName?: string
  x: number
  y: number
  selected?: boolean
  dropTarget?: boolean
  dropKind?: 'folder' | 'recycle'
  fsId?: string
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
  dropTarget,
  dropKind,
  fsId,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onOpen,
  onContextMenu,
}: Props) {
  return (
    <button
      type="button"
      className={`w95-desktop-icon${selected ? ' w95-desktop-icon--selected' : ''}${dropTarget ? ' w95-desktop-icon--drop-target' : ''}`}
      data-desktop-drop={dropKind}
      data-fs-id={fsId}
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
