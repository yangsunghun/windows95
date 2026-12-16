import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../i18n/use-i18n'
import { CloseGlyph, MaximizeGlyph, MinimizeGlyph, RestoreGlyph } from './win95-window'

export type WindowSystemMenuState = {
  windowId: string
  x: number
  y: number
  source: 'icon' | 'titlebar' | 'taskbar' | 'keyboard'
}

type Props = {
  menu: WindowSystemMenuState | null
  minimized: boolean
  maximized: boolean
  resizable: boolean
  hideMinMax: boolean
  onCloseMenu: () => void
  onRestore: () => void
  onMove: () => void
  onSize: () => void
  onMinimize: () => void
  onMaximize: () => void
  onCloseWindow: () => void
}

type MenuActionId = 'restore' | 'move' | 'size' | 'minimize' | 'maximize' | 'close'

export function WindowSystemMenu({
  menu,
  minimized,
  maximized,
  resizable,
  hideMinMax,
  onCloseMenu,
  onRestore,
  onMove,
  onSize,
  onMinimize,
  onMaximize,
  onCloseWindow,
}: Props) {
  const { t } = useI18n()
  const menuRef = useRef<HTMLUListElement>(null)
  const itemRefs = useRef<Partial<Record<MenuActionId, HTMLButtonElement | null>>>({})
  const [coords, setCoords] = useState<{ left: number; top: number }>({ left: 0, top: 0 })

  const items = useMemo(() => {
    const canRestore = minimized || maximized
    const canMove = !minimized && !maximized
    const canSize = resizable && !minimized && !maximized
    const canMinimize = !hideMinMax && !minimized
    const canMaximize = !hideMinMax && resizable && !maximized

    return [
      {
        id: 'restore' as const,
        label: t('sysmenu.restore'),
        mnemonic: 'r',
        disabled: !canRestore,
        icon: <RestoreGlyph />,
        onSelect: onRestore,
      },
      {
        id: 'move' as const,
        label: t('sysmenu.move'),
        mnemonic: 'm',
        disabled: !canMove,
        icon: null,
        onSelect: onMove,
      },
      {
        id: 'size' as const,
        label: t('sysmenu.size'),
        mnemonic: 's',
        disabled: !canSize,
        icon: null,
        onSelect: onSize,
      },
      {
        id: 'minimize' as const,
        label: t('sysmenu.minimize'),
        mnemonic: 'n',
        disabled: !canMinimize,
        icon: <MinimizeGlyph />,
        onSelect: onMinimize,
      },
      {
        id: 'maximize' as const,
        label: t('sysmenu.maximize'),
        mnemonic: 'x',
        disabled: !canMaximize,
        icon: <MaximizeGlyph />,
        onSelect: onMaximize,
      },
      {
        id: 'close' as const,
        label: t('sysmenu.close'),
        mnemonic: 'c',
        disabled: false,
        shortcut: 'Alt+F4',
        isDefault: true,
        dividerBefore: true,
        icon: <CloseGlyph />,
        onSelect: onCloseWindow,
      },
    ]
  }, [
    hideMinMax,
    maximized,
    minimized,
    onCloseWindow,
    onMaximize,
    onMinimize,
    onMove,
    onRestore,
    onSize,
    resizable,
    t,
  ])

  useLayoutEffect(() => {
    if (!menu) return
    const el = menuRef.current
    const width = el ? el.offsetWidth : 156
    const height = el ? el.offsetHeight : 140
    const taskbarH =
      parseInt(getComputedStyle(document.documentElement).getPropertyValue('--w95-taskbar-height'), 10) ||
      28
    const maxLeft = Math.max(4, window.innerWidth - width - 4)
    const maxTop = Math.max(4, window.innerHeight - taskbarH - height - 2)
    const left = Math.max(4, Math.min(menu.x, maxLeft))
    const rawTop = menu.source === 'taskbar' ? menu.y - height : menu.y
    const top = Math.max(4, Math.min(rawTop, maxTop))
    setCoords({ left, top })
  }, [menu])

  const itemsRef = useRef(items)
  const onCloseMenuRef = useRef(onCloseMenu)
  useEffect(() => {
    itemsRef.current = items
    onCloseMenuRef.current = onCloseMenu
  })

  useEffect(() => {
    if (!menu) return
    if (menu.source === 'keyboard') {
      const firstEnabled = itemsRef.current.find((item) => !item.disabled)
      if (firstEnabled) {
        itemRefs.current[firstEnabled.id]?.focus()
      }
    }
  }, [menu])

  useEffect(() => {
    if (!menu) return

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null
      if (!target) return
      if (menuRef.current?.contains(target)) return
      if (target.closest(`[data-sysmenu-trigger="${menu.windowId}"]`)) return
      onCloseMenuRef.current()
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onCloseMenuRef.current()
        return
      }

      if (event.altKey && !event.ctrlKey && !event.metaKey && (event.code === 'Space' || event.key === ' ')) {
        event.preventDefault()
        event.stopPropagation()
        onCloseMenuRef.current()
        return
      }

      const currentItems = itemsRef.current
      const enabledItems = currentItems.filter((item) => !item.disabled)
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        event.stopPropagation()
        if (enabledItems.length === 0) return
        const activeEl = document.activeElement
        const currentIdx = enabledItems.findIndex((item) => itemRefs.current[item.id] === activeEl)
        const delta = event.key === 'ArrowDown' ? 1 : -1
        const nextIdx =
          currentIdx === -1
            ? event.key === 'ArrowDown'
              ? 0
              : enabledItems.length - 1
            : (currentIdx + delta + enabledItems.length) % enabledItems.length
        itemRefs.current[enabledItems[nextIdx].id]?.focus()
        return
      }

      if (!event.ctrlKey && !event.altKey && !event.metaKey && event.key.length === 1) {
        const key = event.key.toLowerCase()
        const match = currentItems.find((item) => item.mnemonic === key)
        if (match && !match.disabled) {
          event.preventDefault()
          event.stopPropagation()
          onCloseMenuRef.current()
          match.onSelect()
        }
      }
    }

    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [menu])

  if (!menu) return null

  return createPortal(
    <ul
      ref={menuRef}
      className="w95-ctx w95-sysmenu w95-window-frame"
      style={{ left: coords.left, top: coords.top }}
      role="menu"
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map((item) => (
        <li key={item.id} className="w95-ctx__entry" role="none">
          {item.dividerBefore ? <div className="w95-ctx__divider" aria-hidden="true" /> : null}
          <button
            ref={(el) => {
              itemRefs.current[item.id] = el
            }}
            type="button"
            role="menuitem"
            className={`w95-ctx__item${item.isDefault ? ' w95-ctx__item--default' : ''}`}
            disabled={item.disabled}
            onClick={() => {
              onCloseMenu()
              item.onSelect()
            }}
          >
            <span className="w95-ctx__check w95-sysmenu__icon">{item.icon}</span>
            <span className="w95-ctx__label">{item.label}</span>
            {item.shortcut ? (
              <span className="w95-ctx__shortcut">{item.shortcut}</span>
            ) : null}
          </button>
        </li>
      ))}
    </ul>,
    document.body,
  )
}
