import { useEffect, useRef, useState, type ReactNode } from 'react'
import { IeThrobber } from '../apps/internet-explorer/ie-throbber'
import { Win95Menubar, type MenubarMenu } from './win95-menubar'

/** Crisp Win95 5x3 down-pointing dropdown triangle */
export function Win95DropdownArrow({ disabled = false }: { disabled?: boolean }) {
  return (
    <svg
      width={disabled ? 6 : 5}
      height={disabled ? 4 : 3}
      viewBox={disabled ? '0 0 6 4' : '0 0 5 3'}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {disabled ? (
        <>
          <rect x="1" y="1" width="5" height="1" fill="#ffffff" />
          <rect x="2" y="2" width="3" height="1" fill="#ffffff" />
          <rect x="3" y="3" width="1" height="1" fill="#ffffff" />
          <rect x="0" y="0" width="5" height="1" fill="#808080" />
          <rect x="1" y="1" width="3" height="1" fill="#808080" />
          <rect x="2" y="2" width="1" height="1" fill="#808080" />
        </>
      ) : (
        <>
          <rect x="0" y="0" width="5" height="1" fill="currentColor" />
          <rect x="1" y="1" width="3" height="1" fill="currentColor" />
          <rect x="2" y="2" width="1" height="1" fill="currentColor" />
        </>
      )}
    </svg>
  )
}

/** Crisp Win95 DFCS_MENUBULLET 5x5 solid radio bullet */
export function Win95RadioDotGlyph() {
  return (
    <svg width="5" height="5" viewBox="0 0 5 5" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="0" width="3" height="5" fill="currentColor" />
      <rect x="0" y="1" width="5" height="3" fill="currentColor" />
    </svg>
  )
}

/** Crisp Win95 7x7 checkmark glyph */
export function Win95CheckGlyph() {
  return (
    <svg width="7" height="7" viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
      <path
        fill="currentColor"
        d="M0 3h1v1h1v1h1V4h1V3h1V2h1V1h1v2H6v1H5v1H4v1H3v1H2V6H1V5H0V3z"
      />
    </svg>
  )
}

export type ExplorerToolbarIconName =
  | 'back'
  | 'forward'
  | 'up'
  | 'cut'
  | 'copy'
  | 'paste'
  | 'undo'
  | 'delete'
  | 'properties'
  | 'views'

const EXPLORER_TOOL_INDEX: Record<ExplorerToolbarIconName, number> = {
  back: 0,
  forward: 1,
  up: 2,
  cut: 3,
  copy: 4,
  paste: 5,
  undo: 6,
  delete: 7,
  properties: 8,
  views: 9,
}

/** Shared SHDOCVW.DLL Explorer/Folder 22x20 toolbar icon sprite */
export function Win95ExplorerToolSprite({ name }: { name: ExplorerToolbarIconName }) {
  const idx = EXPLORER_TOOL_INDEX[name]
  return (
    <span
      className="w95-rebar__exp-sprite"
      style={{ backgroundPosition: `${-idx * 22}px 0px` }}
      aria-hidden="true"
    />
  )
}

/** Shared IE 4.01 Row 1: Gripper + Win95Menubar + Right-docked Black 'e' Throbber */
export function Win95RebarMenubarRow({
  menus,
  loading = false,
}: {
  menus: readonly MenubarMenu[]
  loading?: boolean
}) {
  return (
    <div className="w95-rebar__row w95-rebar__menubar-row">
      <span className="w95-rebar__gripper" aria-hidden="true" />
      <div className="w95-rebar__menubar-wrap">
        <Win95Menubar menus={menus} />
      </div>
      <IeThrobber loading={loading} />
    </div>
  )
}

/** Shared IE 4.01 Row 2: Gripper + Standard Flat-to-Raised Toolbar */
export function Win95RebarToolbarRow({ children }: { children: ReactNode }) {
  return (
    <div className="w95-rebar__row w95-rebar__toolbar-row">
      <span className="w95-rebar__gripper w95-rebar__gripper--tall" aria-hidden="true" />
      <div className="w95-rebar__toolbar">{children}</div>
    </div>
  )
}

export function Win95RebarSeparator() {
  return <span className="w95-rebar__sep" aria-hidden="true" />
}

export function Win95RebarToolButton({
  icon,
  label,
  title,
  disabled = false,
  active = false,
  onClick,
}: {
  icon: ReactNode
  label: string
  title?: string
  disabled?: boolean
  active?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      className={`w95-rebar__toolbtn${active ? ' w95-rebar__toolbtn--active' : ''}`}
      title={title ?? label}
      aria-label={title ?? label}
      disabled={disabled}
      onClick={onClick}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

export type RebarMenuItem =
  | { type: 'divider' }
  | {
      type?: 'item'
      key: string
      label: string
      checked?: boolean
      radio?: boolean
      disabled?: boolean
      onSelect: () => void
    }

/**
 * Shared IE 4.01 Split Toolbar Button (e.g. Back ▾, Forward ▾, Views ▾).
 * Renders a standard Win95 3D dropdown menu (.w95-dropdown.w95-window-frame)
 * with optional radio bullet / checkmark column or compact history list items.
 */
export function Win95RebarSplitButton({
  icon,
  label,
  title,
  arrowLabel,
  disabled = false,
  menuItems,
  showCheckColumn = false,
  menuMinWidth,
  menuMaxWidth,
  align = 'left',
  onClick,
}: {
  icon: ReactNode
  label: string
  title?: string
  arrowLabel?: string
  disabled?: boolean
  menuItems: readonly RebarMenuItem[]
  showCheckColumn?: boolean
  menuMinWidth?: number
  menuMaxWidth?: number
  align?: 'left' | 'right'
  onClick: () => void
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const hasMenuItems = menuItems.length > 0
  const arrowDisabled = disabled || !hasMenuItems

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const isMenuVisible = open && !arrowDisabled

  return (
    <div
      ref={wrapRef}
      className={`w95-rebar__splitbtn${isMenuVisible ? ' w95-rebar__splitbtn--open' : ''}`}
    >
      <button
        type="button"
        className="w95-rebar__toolbtn"
        title={title ?? label}
        aria-label={title ?? label}
        disabled={disabled}
        onClick={() => {
          setOpen(false)
          onClick()
        }}
      >
        {icon}
        <span>{label}</span>
      </button>
      <button
        type="button"
        className="w95-rebar__splitbtn-arrow"
        aria-label={arrowLabel ?? title ?? label}
        aria-haspopup="menu"
        aria-expanded={isMenuVisible}
        disabled={arrowDisabled}
        onClick={(e) => {
          e.stopPropagation()
          setOpen((prev) => !prev)
        }}
      >
        <Win95DropdownArrow disabled={arrowDisabled} />
      </button>

      {isMenuVisible ? (
        <ul
          className={`w95-dropdown w95-window-frame w95-rebar__menu${
            align === 'right' ? ' w95-rebar__menu--right' : ''
          }`}
          role="menu"
          style={{
            minWidth: menuMinWidth ?? (showCheckColumn ? 116 : 156),
            maxWidth: menuMaxWidth,
          }}
        >
          {menuItems.map((item, idx) => {
            if (item.type === 'divider') {
              return <li key={`div-${idx}`} className="w95-dropdown__divider" aria-hidden="true" />
            }
            return (
              <li key={item.key} role="none">
                <button
                  type="button"
                  role={item.radio !== undefined ? 'menuitemradio' : 'menuitem'}
                  aria-checked={item.radio !== undefined ? item.radio : item.checked}
                  className={`w95-dropdown__item${showCheckColumn ? '' : ' w95-rebar__menu-item--plain'}`}
                  disabled={item.disabled}
                  onClick={(e) => {
                    e.stopPropagation()
                    setOpen(false)
                    item.onSelect()
                  }}
                >
                  {showCheckColumn ? (
                    <span className="w95-dropdown__check">
                      {item.radio ? (
                        <Win95RadioDotGlyph />
                      ) : item.checked ? (
                        <Win95CheckGlyph />
                      ) : null}
                    </span>
                  ) : null}
                  <span className="w95-dropdown__label w95-rebar__menu-label">{item.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
