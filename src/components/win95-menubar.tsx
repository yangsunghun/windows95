import { useEffect, useRef, useState } from 'react'

export type MenubarItem =
  | { type: 'divider' }
  | {
      type?: 'item'
      id?: string
      label: string
      shortcut?: string
      checked?: boolean
      disabled?: boolean
      onSelect?: () => void
    }

export type MenubarMenu = {
  id: string
  label: string
  items: readonly MenubarItem[]
}

type Props = {
  menus: readonly MenubarMenu[]
}

function CheckGlyph() {
  return (
    <svg width="7" height="7" viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
      <path
        fill="currentColor"
        d="M0 3h1v1h1v1h1V4h1V3h1V2h1V1h1v2H6v1H5v1H4v1H3v1H2V6H1V5H0V3z"
      />
    </svg>
  )
}

export function Win95Menubar({ menus }: Props) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!openMenuId) return

    const onMouseDown = (event: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) {
        setOpenMenuId(null)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuId(null)
      }
    }

    window.addEventListener('mousedown', onMouseDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [openMenuId])

  return (
    <div ref={barRef} className="w95-menubar" role="menubar">
      {menus.map((menu) => {
        const isOpen = openMenuId === menu.id
        return (
          <div key={menu.id} className="w95-menubar__dropdown-wrap">
            <button
              type="button"
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={isOpen}
              className={`w95-menubar__btn${isOpen ? ' w95-menubar__btn--open' : ''}`}
              onMouseDown={(e) => {
                e.stopPropagation()
                setOpenMenuId((prev) => (prev === menu.id ? null : menu.id))
              }}
              onMouseEnter={() => {
                if (openMenuId !== null && openMenuId !== menu.id) {
                  setOpenMenuId(menu.id)
                }
              }}
            >
              {menu.label}
            </button>

            {isOpen ? (
              <ul className="w95-dropdown w95-window-frame" role="menu">
                {menu.items.map((item, idx) => {
                  if (item.type === 'divider') {
                    return (
                      <li
                        key={`div-${idx}`}
                        className="w95-dropdown__divider"
                        aria-hidden="true"
                      />
                    )
                  }
                  return (
                    <li key={item.id ?? `${item.label}-${idx}`} role="none">
                      <button
                        type="button"
                        role="menuitem"
                        className="w95-dropdown__item"
                        disabled={item.disabled}
                        onClick={() => {
                          setOpenMenuId(null)
                          item.onSelect?.()
                        }}
                      >
                        <span className="w95-dropdown__check">
                          {item.checked ? <CheckGlyph /> : null}
                        </span>
                        <span className="w95-dropdown__label">{item.label}</span>
                        {item.shortcut ? (
                          <span className="w95-dropdown__shortcut">{item.shortcut}</span>
                        ) : null}
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
