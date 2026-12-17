import type { CSSProperties, MouseEvent, PointerEvent } from 'react'
import { Win95IconLabel } from './win95-icon-label'
import { Win95ShortcutBadge } from './win95-shortcut-dialog'

type Props = {
  label: string
  iconSrc: string
  iconClassName?: string
  shortcut?: boolean
  x: number
  y: number
  selected?: boolean
  focused?: boolean
  cut?: boolean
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
  shortcut = false,
  x,
  y,
  selected,
  focused,
  cut,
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
      className={`w95-desktop-icon${selected ? ' w95-desktop-icon--selected' : ''}${focused ? ' w95-desktop-icon--focused' : ''}${cut ? ' w95-item--cut' : ''}${dropTarget ? ' w95-desktop-icon--drop-target' : ''}`}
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
      <span
        className="w95-icon-glyph"
        style={{ '--w95-icon-mask': `url("${iconSrc}")` } as CSSProperties}
      >
        <img
          src={iconSrc}
          alt=""
          width={32}
          height={32}
          draggable={false}
          className={iconClassName}
        />
        {shortcut ? <Win95ShortcutBadge /> : null}
      </span>
      <Win95IconLabel text={label} className="w95-desktop-icon__label" />
    </button>
  )
}
