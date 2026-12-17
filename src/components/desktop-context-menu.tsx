import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { AppId } from '../apps/registry'
import { useI18n } from '../i18n/use-i18n'

export type DesktopContextMenuState =
  | { kind: 'desktop'; x: number; y: number }
  | { kind: 'icon'; appId: AppId; x: number; y: number }
  | { kind: 'fs'; nodeId: string; x: number; y: number }

type Props = {
  menu: DesktopContextMenuState | null
  autoArrange: boolean
  canPaste?: boolean
  onClose: () => void
  onArrangeByName: () => void
  onArrangeByType: () => void
  onToggleAutoArrange: () => void
  onLineUpIcons: () => void
  onPaste?: () => void
  onNewTextDocument: () => void
  onNewFolder: () => void
  onOpenProperties: () => void
  onOpenApp: (id: AppId) => void
  onOpenFsNode: (nodeId: string) => void
  onFsCut?: (nodeId: string) => void
  onFsCopy?: (nodeId: string) => void
  onFsDelete: (nodeId: string) => void
  onFsRename: (nodeId: string) => void
}

function SubmenuArrow() {
  return (
    <svg
      className="w95-ctx__arrow"
      width="4"
      height="7"
      viewBox="0 0 4 7"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 0h1v7H0V0zm1 1h1v5H1V1zm1 1h1v3H2V2zm1 1h1v1H3V3z"
      />
    </svg>
  )
}

function CheckGlyph() {
  return (
    <svg
      width="7"
      height="7"
      viewBox="0 0 7 7"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 3h1v1h1v1h1V4h1V3h1V2h1V1h1v2H6v1H5v1H4v1H3v1H2V6H1V5H0V3z"
      />
    </svg>
  )
}

export function DesktopContextMenu({
  menu,
  autoArrange,
  canPaste = false,
  onClose,
  onArrangeByName,
  onArrangeByType,
  onToggleAutoArrange,
  onLineUpIcons,
  onPaste,
  onNewTextDocument,
  onNewFolder,
  onOpenProperties,
  onOpenApp,
  onOpenFsNode,
  onFsCut,
  onFsCopy,
  onFsDelete,
  onFsRename,
}: Props) {
  const { t } = useI18n()
  const menuRef = useRef<HTMLUListElement>(null)
  const [coords, setCoords] = useState<{ left: number; top: number; flipSub: boolean }>({
    left: 0,
    top: 0,
    flipSub: false,
  })

  useLayoutEffect(() => {
    if (!menu) return
    const el = menuRef.current
    const width = el ? el.offsetWidth : 180
    const height = el ? el.offsetHeight : 200
    const taskbarH =
      parseInt(getComputedStyle(document.documentElement).getPropertyValue('--w95-taskbar-height'), 10) ||
      28
    const maxLeft = Math.max(4, window.innerWidth - width - 4)
    const maxTop = Math.max(4, window.innerHeight - taskbarH - height - 4)
    const left = Math.min(menu.x, maxLeft)
    const top = Math.min(menu.y, maxTop)
    const flipSub = left + width + 150 > window.innerWidth
    setCoords({ left, top, flipSub })
  }, [menu])

  useEffect(() => {
    if (!menu) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menu, onClose])

  if (!menu) return null

  const runAndClose = (fn: () => void) => {
    onClose()
    fn()
  }

  const subClass = `w95-ctx-submenu w95-window-frame${coords.flipSub ? ' w95-ctx-submenu--left' : ''}`

  return (
    <ul
      ref={menuRef}
      className="w95-ctx w95-window-frame"
      style={{ left: coords.left, top: coords.top }}
      role="menu"
      onMouseDown={(e) => {
        e.stopPropagation()
        if ((e.target as HTMLElement | null)?.closest('[aria-haspopup="menu"]')) {
          e.preventDefault()
        }
      }}
      onMouseOver={(e) => {
        const active = document.activeElement
        if (active instanceof HTMLElement && e.currentTarget.contains(active)) {
          active.blur()
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {menu.kind === 'desktop' ? (
        <>
          <li className="w95-ctx__entry">
            <button type="button" className="w95-ctx__item" aria-haspopup="menu">
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.arrangeIcons')}</span>
              <SubmenuArrow />
            </button>
            <ul className={subClass} role="menu">
              <li className="w95-ctx__entry">
                <button
                  type="button"
                  className="w95-ctx__item"
                  onClick={() => runAndClose(onArrangeByName)}
                >
                  <span className="w95-ctx__check" />
                  <span className="w95-ctx__label">{t('ctx.byName')}</span>
                </button>
              </li>
              <li className="w95-ctx__entry">
                <button
                  type="button"
                  className="w95-ctx__item"
                  onClick={() => runAndClose(onArrangeByType)}
                >
                  <span className="w95-ctx__check" />
                  <span className="w95-ctx__label">{t('ctx.byType')}</span>
                </button>
              </li>
              <li className="w95-ctx__entry">
                <button type="button" className="w95-ctx__item" disabled>
                  <span className="w95-ctx__check" />
                  <span className="w95-ctx__label">{t('ctx.bySize')}</span>
                </button>
              </li>
              <li className="w95-ctx__entry">
                <button type="button" className="w95-ctx__item" disabled>
                  <span className="w95-ctx__check" />
                  <span className="w95-ctx__label">{t('ctx.byDate')}</span>
                </button>
              </li>
              <li className="w95-ctx__divider" aria-hidden="true" />
              <li className="w95-ctx__entry">
                <button
                  type="button"
                  className="w95-ctx__item"
                  onClick={() => runAndClose(onToggleAutoArrange)}
                >
                  <span className="w95-ctx__check">
                    {autoArrange ? <CheckGlyph /> : null}
                  </span>
                  <span className="w95-ctx__label">{t('ctx.autoArrange')}</span>
                </button>
              </li>
            </ul>
          </li>

          <li className="w95-ctx__entry">
            <button
              type="button"
              className="w95-ctx__item"
              onClick={() => runAndClose(onLineUpIcons)}
            >
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.lineUpIcons')}</span>
            </button>
          </li>

          <li className="w95-ctx__divider" aria-hidden="true" />

          <li className="w95-ctx__entry">
            <button
              type="button"
              className="w95-ctx__item"
              disabled={!canPaste || !onPaste}
              onClick={() => {
                if (onPaste) runAndClose(onPaste)
              }}
            >
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.paste')}</span>
            </button>
          </li>
          <li className="w95-ctx__entry">
            <button type="button" className="w95-ctx__item" disabled>
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.pasteShortcut')}</span>
            </button>
          </li>

          <li className="w95-ctx__divider" aria-hidden="true" />

          <li className="w95-ctx__entry">
            <button type="button" className="w95-ctx__item" aria-haspopup="menu">
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.new')}</span>
              <SubmenuArrow />
            </button>
            <ul className={subClass} role="menu">
              <li className="w95-ctx__entry">
                <button
                  type="button"
                  className="w95-ctx__item"
                  onClick={() => runAndClose(onNewFolder)}
                >
                  <span className="w95-ctx__check" />
                  <span className="w95-ctx__label">{t('ctx.newFolder')}</span>
                </button>
              </li>
              <li className="w95-ctx__entry">
                <button type="button" className="w95-ctx__item" disabled>
                  <span className="w95-ctx__check" />
                  <span className="w95-ctx__label">{t('ctx.newShortcut')}</span>
                </button>
              </li>
              <li className="w95-ctx__divider" aria-hidden="true" />
              <li className="w95-ctx__entry">
                <button
                  type="button"
                  className="w95-ctx__item"
                  onClick={() => runAndClose(onNewTextDocument)}
                >
                  <span className="w95-ctx__check" />
                  <span className="w95-ctx__label">{t('ctx.newTextDoc')}</span>
                </button>
              </li>
            </ul>
          </li>

          <li className="w95-ctx__divider" aria-hidden="true" />

          <li className="w95-ctx__entry">
            <button
              type="button"
              className="w95-ctx__item"
              onClick={() => runAndClose(onOpenProperties)}
            >
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.properties')}</span>
            </button>
          </li>
        </>
      ) : menu.kind === 'icon' ? (
        <>
          <li className="w95-ctx__entry">
            <button
              type="button"
              className="w95-ctx__item w95-ctx__item--default"
              onClick={() => runAndClose(() => onOpenApp(menu.appId))}
            >
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.open')}</span>
            </button>
          </li>

          <li className="w95-ctx__divider" aria-hidden="true" />

          <li className="w95-ctx__entry">
            <button type="button" className="w95-ctx__item" disabled>
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.cut')}</span>
            </button>
          </li>
          <li className="w95-ctx__entry">
            <button type="button" className="w95-ctx__item" disabled>
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.copy')}</span>
            </button>
          </li>

          <li className="w95-ctx__divider" aria-hidden="true" />

          <li className="w95-ctx__entry">
            <button type="button" className="w95-ctx__item" disabled>
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.createShortcut')}</span>
            </button>
          </li>
          <li className="w95-ctx__entry">
            <button type="button" className="w95-ctx__item" disabled>
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.delete')}</span>
            </button>
          </li>
          <li className="w95-ctx__entry">
            <button type="button" className="w95-ctx__item" disabled>
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.rename')}</span>
            </button>
          </li>

          <li className="w95-ctx__divider" aria-hidden="true" />

          <li className="w95-ctx__entry">
            <button
              type="button"
              className="w95-ctx__item"
              onClick={() => runAndClose(onOpenProperties)}
            >
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.properties')}</span>
            </button>
          </li>
        </>
      ) : (
        <>
          <li className="w95-ctx__entry">
            <button
              type="button"
              className="w95-ctx__item w95-ctx__item--default"
              onClick={() => runAndClose(() => onOpenFsNode(menu.nodeId))}
            >
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.open')}</span>
            </button>
          </li>

          <li className="w95-ctx__divider" aria-hidden="true" />

          <li className="w95-ctx__entry">
            <button
              type="button"
              className="w95-ctx__item"
              disabled={!onFsCut}
              onClick={() => {
                if (onFsCut) runAndClose(() => onFsCut(menu.nodeId))
              }}
            >
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.cut')}</span>
            </button>
          </li>
          <li className="w95-ctx__entry">
            <button
              type="button"
              className="w95-ctx__item"
              disabled={!onFsCopy}
              onClick={() => {
                if (onFsCopy) runAndClose(() => onFsCopy(menu.nodeId))
              }}
            >
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.copy')}</span>
            </button>
          </li>

          <li className="w95-ctx__divider" aria-hidden="true" />

          <li className="w95-ctx__entry">
            <button
              type="button"
              className="w95-ctx__item"
              onClick={() => runAndClose(() => onFsDelete(menu.nodeId))}
            >
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.delete')}</span>
            </button>
          </li>
          <li className="w95-ctx__entry">
            <button
              type="button"
              className="w95-ctx__item"
              onClick={() => runAndClose(() => onFsRename(menu.nodeId))}
            >
              <span className="w95-ctx__check" />
              <span className="w95-ctx__label">{t('ctx.rename')}</span>
            </button>
          </li>
        </>
      )}
    </ul>
  )
}
