import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'

type ResizeDir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const RESIZE_DIRS: readonly ResizeDir[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']

export function MinimizeGlyph() {
  return (
    <svg width="8" height="7" viewBox="0 0 8 7" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="5" width="6" height="2" fill="currentColor" />
    </svg>
  )
}

export function MaximizeGlyph() {
  return (
    <svg width="9" height="9" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M0 0h9v9H0V0zm1 2v6h7V2H1z" fill="currentColor" />
    </svg>
  )
}

export function RestoreGlyph() {
  return (
    <svg width="9" height="9" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="0" width="6" height="2" fill="currentColor" />
      <rect x="2" y="2" width="1" height="1" fill="currentColor" />
      <rect x="7" y="2" width="1" height="4" fill="currentColor" />
      <rect x="6" y="5" width="1" height="1" fill="currentColor" />
      <path d="M0 3h6v6H0V3zm1 2v3h4V5H1z" fill="currentColor" />
    </svg>
  )
}

export function CloseGlyph() {
  return (
    <svg width="8" height="7" viewBox="0 0 8 7" shapeRendering="crispEdges" aria-hidden="true">
      <polygon
        fill="currentColor"
        points="3 3 2 3 2 2 1 2 1 1 0 1 0 0 2 0 2 1 3 1 3 2 5 2 5 1 6 1 6 0 8 0 8 1 7 1 7 2 6 2 6 3 5 3 5 4 6 4 6 5 7 5 7 6 8 6 8 7 6 7 6 6 5 6 5 5 3 5 3 6 2 6 2 7 0 7 0 6 1 6 1 5 2 5 2 4 3 4"
      />
    </svg>
  )
}

function ResizeGripGlyph() {
  const stripes = [0, 4, 8]
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
      {stripes.map((offset) => {
        const len = 11 - offset
        return (
          <g key={offset}>
            {Array.from({ length: len }, (_, i) => (
              <rect
                key={`h-${i}`}
                x={10 - i}
                y={offset + i}
                width="1"
                height="1"
                fill="var(--w95-highlight)"
              />
            ))}
            {Array.from({ length: len + 1 }, (_, i) => (
              <rect
                key={`s1-${i}`}
                x={11 - i}
                y={offset + i}
                width="1"
                height="1"
                fill="var(--w95-shadow)"
              />
            ))}
            {Array.from({ length: len }, (_, i) => (
              <rect
                key={`s2-${i}`}
                x={11 - i}
                y={offset + 1 + i}
                width="1"
                height="1"
                fill="var(--w95-shadow)"
              />
            ))}
          </g>
        )
      })}
    </svg>
  )
}

type Props = {
  windowId?: string
  title: string
  iconSrc?: string
  children: ReactNode
  footer?: ReactNode
  x: number
  y: number
  width: number
  height: number
  zIndex: number
  active?: boolean
  maximized?: boolean
  resizable?: boolean
  minWidth?: number
  minHeight?: number
  noBodyPadding?: boolean
  hideMinMax?: boolean
  keyboardAction?: { kind: 'move' | 'size'; token: number } | null
  onFocus: () => void
  onClose: () => void
  onMinimize: () => void
  onToggleMaximize: () => void
  onMove: (x: number, y: number) => void
  onResize?: (x: number, y: number, width: number, height: number) => void
  onOpenSystemMenu?: (pos: { x: number; y: number; source: 'icon' | 'titlebar' }) => void
  onCloseSystemMenu?: () => void
  onKeyboardActionDone?: () => void
}

export function Win95Window({
  windowId,
  title,
  iconSrc,
  children,
  footer,
  x,
  y,
  width,
  height,
  zIndex,
  active = true,
  maximized = false,
  resizable = false,
  minWidth = 220,
  minHeight = 140,
  noBodyPadding = false,
  hideMinMax = false,
  keyboardAction = null,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onMove,
  onResize,
  onOpenSystemMenu,
  onCloseSystemMenu,
  onKeyboardActionDone,
}: Props) {
  const windowRef = useRef<HTMLDivElement>(null)
  const lastIconClickRef = useRef(0)
  const [outlineRect, setOutlineRect] = useState<{
    x: number
    y: number
    width: number
    height: number
  } | null>(null)
  const kbActionRef = useRef<{
    kind: 'move' | 'size'
    originX: number
    originY: number
    originW: number
    originH: number
    nextX: number
    nextY: number
    nextW: number
    nextH: number
    moved: boolean
  } | null>(null)
  const latestGeomRef = useRef({
    x,
    y,
    width,
    height,
    maximized,
    resizable,
    minWidth,
    minHeight,
    onMove,
    onResize,
    onKeyboardActionDone,
  })
  useEffect(() => {
    latestGeomRef.current = {
      x,
      y,
      width,
      height,
      maximized,
      resizable,
      minWidth,
      minHeight,
      onMove,
      onResize,
      onKeyboardActionDone,
    }
  })
  const dragRef = useRef<{
    startX: number
    startY: number
    originX: number
    originY: number
    moved: boolean
    nextX: number
    nextY: number
  } | null>(null)

  const resizeRef = useRef<{
    dir: ResizeDir
    startX: number
    startY: number
    originX: number
    originY: number
    originW: number
    originH: number
    moved: boolean
    nextX: number
    nextY: number
    nextW: number
    nextH: number
  } | null>(null)

  // Allow pressing Escape during wireframe move/resize to cancel (authentic Win95 behavior)
  useEffect(() => {
    if (!outlineRect || kbActionRef.current) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      dragRef.current = null
      resizeRef.current = null
      setOutlineRect(null)
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [outlineRect])

  // Authentic Win95 System Menu keyboard Move / Size wireframe mode
  const kbToken = keyboardAction?.token ?? null
  const kbKind = keyboardAction?.kind ?? null
  useEffect(() => {
    if (kbToken === null || !kbKind) return
    const g = latestGeomRef.current
    if (g.maximized) {
      g.onKeyboardActionDone?.()
      return
    }
    if (kbKind === 'size' && (!g.resizable || !g.onResize)) {
      g.onKeyboardActionDone?.()
      return
    }

    const session = {
      kind: kbKind,
      originX: g.x,
      originY: g.y,
      originW: g.width,
      originH: g.height,
      nextX: g.x,
      nextY: g.y,
      nextW: g.width,
      nextH: g.height,
      moved: false,
    }
    kbActionRef.current = session
    setOutlineRect({ x: g.x, y: g.y, width: g.width, height: g.height })

    const prevCursor = document.body.style.cursor
    document.body.style.cursor = kbKind === 'move' ? 'move' : 'nwse-resize'

    const finish = (commit: boolean) => {
      const current = kbActionRef.current
      kbActionRef.current = null
      document.body.style.cursor = prevCursor
      setOutlineRect(null)
      const latest = latestGeomRef.current
      latest.onKeyboardActionDone?.()
      if (!commit || !current?.moved) return
      if (current.kind === 'move') {
        latest.onMove(current.nextX, current.nextY)
      } else if (latest.onResize) {
        latest.onResize(current.nextX, current.nextY, current.nextW, current.nextH)
      }
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const current = kbActionRef.current
      if (!current) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        finish(false)
        return
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        event.stopPropagation()
        finish(true)
        return
      }

      const step = event.ctrlKey ? 1 : 10
      let dx = 0
      let dy = 0
      if (event.key === 'ArrowLeft') dx = -step
      else if (event.key === 'ArrowRight') dx = step
      else if (event.key === 'ArrowUp') dy = -step
      else if (event.key === 'ArrowDown') dy = step
      else return

      event.preventDefault()
      event.stopPropagation()
      current.moved = true

      const latest = latestGeomRef.current
      if (current.kind === 'move') {
        const maxX = Math.max(0, window.innerWidth - 60)
        const maxY = Math.max(0, window.innerHeight - 54)
        current.nextX = Math.round(
          Math.max(-current.nextW + 60, Math.min(maxX, current.nextX + dx)),
        )
        current.nextY = Math.round(Math.max(0, Math.min(maxY, current.nextY + dy)))
      } else {
        const workspaceRight = window.innerWidth
        const taskbarH =
        parseInt(getComputedStyle(document.documentElement).getPropertyValue('--w95-taskbar-height'), 10) ||
        28
      const workspaceBottom = window.innerHeight - taskbarH
        const maxW = Math.max(latest.minWidth, workspaceRight - current.nextX)
        const maxH = Math.max(latest.minHeight, workspaceBottom - current.nextY)
        current.nextW = Math.round(Math.min(maxW, Math.max(latest.minWidth, current.nextW + dx)))
        current.nextH = Math.round(Math.min(maxH, Math.max(latest.minHeight, current.nextH + dy)))
      }

      setOutlineRect({
        x: current.nextX,
        y: current.nextY,
        width: current.nextW,
        height: current.nextH,
      })
    }

    const onPointerDown = (event: globalThis.PointerEvent) => {
      event.preventDefault()
      finish(true)
    }

    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      kbActionRef.current = null
      document.body.style.cursor = prevCursor
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('pointerdown', onPointerDown, true)
    }
  }, [kbKind, kbToken])

  const onTitlePointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (maximized || event.button !== 0) return
      onFocus()
      dragRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        originX: x,
        originY: y,
        moved: false,
        nextX: x,
        nextY: y,
      }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    [maximized, onFocus, x, y],
  )

  const onTitlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current
      if (!drag) return
      const dx = event.clientX - drag.startX
      const dy = event.clientY - drag.startY
      if (!drag.moved && Math.hypot(dx, dy) < 2) return
      drag.moved = true
      const maxX = Math.max(0, window.innerWidth - 60)
      const maxY = Math.max(0, window.innerHeight - 54)
      const nextX = Math.round(Math.max(-width + 60, Math.min(maxX, drag.originX + dx)))
      const nextY = Math.round(Math.max(0, Math.min(maxY, drag.originY + dy)))
      drag.nextX = nextX
      drag.nextY = nextY
      setOutlineRect({ x: nextX, y: nextY, width, height })
    },
    [height, width],
  )

  const onTitlePointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current
      dragRef.current = null
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      setOutlineRect(null)
      if (drag?.moved) {
        onMove(drag.nextX, drag.nextY)
      }
    },
    [onMove],
  )

  const onResizePointerDown = useCallback(
    (dir: ResizeDir, event: PointerEvent<HTMLDivElement>) => {
      if (!resizable || maximized || !onResize || event.button !== 0) return
      event.stopPropagation()
      onFocus()
      resizeRef.current = {
        dir,
        startX: event.clientX,
        startY: event.clientY,
        originX: x,
        originY: y,
        originW: width,
        originH: height,
        moved: false,
        nextX: x,
        nextY: y,
        nextW: width,
        nextH: height,
      }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    [resizable, maximized, onResize, onFocus, x, y, width, height],
  )

  const onResizePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const r = resizeRef.current
      if (!r || !onResize) return
      const dx = event.clientX - r.startX
      const dy = event.clientY - r.startY
      if (!r.moved && Math.hypot(dx, dy) < 2) return
      r.moved = true
      const taskbarH =
        parseInt(getComputedStyle(document.documentElement).getPropertyValue('--w95-taskbar-height'), 10) ||
        28
      const workspaceBottom = window.innerHeight - taskbarH
      const maxH = Math.max(minHeight, workspaceBottom - r.originY)

      let nextX = r.originX
      let nextY = r.originY
      let nextW = r.originW
      let nextH = r.originH

      if (r.dir.includes('e')) {
        nextW = Math.max(minWidth, r.originW + dx)
      }
      if (r.dir.includes('s')) {
        nextH = Math.min(maxH, Math.max(minHeight, r.originH + dy))
      }
      if (r.dir.includes('w')) {
        const right = r.originX + r.originW
        nextX = Math.max(0, Math.min(r.originX + dx, right - minWidth))
        nextW = right - nextX
      }
      if (r.dir.includes('n')) {
        const bottom = r.originY + r.originH
        nextY = Math.max(0, Math.min(r.originY + dy, bottom - minHeight))
        nextH = Math.min(workspaceBottom, bottom - nextY)
      }

      r.nextX = Math.round(nextX)
      r.nextY = Math.round(nextY)
      r.nextW = Math.round(nextW)
      r.nextH = Math.round(nextH)
      setOutlineRect({ x: r.nextX, y: r.nextY, width: r.nextW, height: r.nextH })
    },
    [onResize, minWidth, minHeight],
  )

  const onResizePointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const r = resizeRef.current
      resizeRef.current = null
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      setOutlineRect(null)
      if (r?.moved && onResize) {
        onResize(r.nextX, r.nextY, r.nextW, r.nextH)
      }
    },
    [onResize],
  )

  useEffect(() => {
    if (!active) return
    const winEl = windowRef.current
    if (!winEl) return
    const current = document.activeElement
    if (current && winEl.contains(current)) return
    const shell = winEl.querySelector<HTMLElement>('.w95-shell-app[tabindex="-1"]')
    shell?.focus({ preventScroll: true })
  }, [active])

  const outerStyle: CSSProperties = maximized
    ? {
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        width: 'auto',
        height: 'auto',
        zIndex,
      }
    : {
        left: x,
        top: y,
        width,
        height,
        zIndex,
      }

  return (
    <div
      ref={windowRef}
      data-window-id={windowId}
      className={`w95-window w95-window-frame${active ? '' : ' w95-window--inactive'}${maximized ? ' w95-window--maximized' : ''}${resizable && !maximized ? ' w95-window--resizable' : ''}`}
      style={outerStyle}
      role="presentation"
      onMouseDown={onFocus}
    >
      {resizable && !maximized
        ? RESIZE_DIRS.map((dir) => (
            <div
              key={dir}
              className={`w95-resize-handle w95-resize-handle--${dir}`}
              onPointerDown={(e) => onResizePointerDown(dir, e)}
              onPointerMove={onResizePointerMove}
              onPointerUp={onResizePointerUp}
              onPointerCancel={onResizePointerUp}
            >
              {dir === 'se' ? <ResizeGripGlyph /> : null}
            </div>
          ))
        : null}

      <div className="w95-window__inside">
        <div
          data-titlebar-for={windowId}
          className={`w95-titlebar${active ? '' : ' w95-titlebar--inactive'}`}
          onPointerDown={onTitlePointerDown}
          onPointerMove={onTitlePointerMove}
          onPointerUp={onTitlePointerUp}
          onPointerCancel={onTitlePointerUp}
          onDoubleClick={hideMinMax || !resizable ? undefined : onToggleMaximize}
          onContextMenu={(e) => {
            if (!onOpenSystemMenu) return
            e.preventDefault()
            e.stopPropagation()
            onFocus()
            onOpenSystemMenu({
              x: e.clientX,
              y: e.clientY,
              source: 'titlebar',
            })
          }}
        >
          <div className="w95-titlebar__label">
            {iconSrc ? (
              <button
                type="button"
                className="w95-titlebar__icon-btn"
                data-sysmenu-trigger={windowId}
                aria-label="system menu"
                aria-haspopup="menu"
                onPointerDown={(e) => {
                  if (e.button === 0) e.stopPropagation()
                }}
                onMouseDown={(e) => {
                  if (e.button !== 0) return
                  e.stopPropagation()
                  onFocus()
                  const now = performance.now()
                  const isDouble = e.detail >= 2 || now - lastIconClickRef.current < 400
                  lastIconClickRef.current = isDouble ? 0 : now
                  if (isDouble) {
                    onCloseSystemMenu?.()
                    onClose()
                    return
                  }
                  const titlebarEl = e.currentTarget.closest('.w95-titlebar')
                  const rect = (titlebarEl ?? e.currentTarget).getBoundingClientRect()
                  onOpenSystemMenu?.({
                    x: Math.round(rect.left),
                    y: Math.round(rect.bottom),
                    source: 'icon',
                  })
                }}
                onDoubleClick={(e) => e.stopPropagation()}
              >
                <img className="w95-titlebar__icon" src={iconSrc} alt="" draggable={false} />
              </button>
            ) : null}
            <span>{title}</span>
          </div>
          <div
            className="w95-titlebar__controls"
            onPointerDown={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
          >
            {hideMinMax ? null : (
              <>
                <button
                  type="button"
                  className="w95-titlebtn w95-bevel-out"
                  aria-label="minimize"
                  onClick={(e) => {
                    e.stopPropagation()
                    onMinimize()
                  }}
                >
                  <MinimizeGlyph />
                </button>
                <button
                  type="button"
                  className="w95-titlebtn w95-bevel-out"
                  aria-label={maximized ? 'restore' : 'maximize'}
                  disabled={!resizable}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (resizable) onToggleMaximize()
                  }}
                >
                  {maximized ? <RestoreGlyph /> : <MaximizeGlyph />}
                </button>
              </>
            )}
            <button
              type="button"
              className={`w95-titlebtn${hideMinMax ? '' : ' w95-titlebtn--close'} w95-bevel-out`}
              aria-label="close"
              onClick={(e) => {
                e.stopPropagation()
                onClose()
              }}
            >
              <CloseGlyph />
            </button>
          </div>
        </div>
        <div className={`w95-body w95-body--grow${noBodyPadding ? ' w95-body--flush' : ''}`}>
          {children}
        </div>
        {footer ? <div className="w95-footer">{footer}</div> : null}
      </div>
      {outlineRect
        ? createPortal(
            <div
              className="w95-window-drag-outline"
              style={{
                left: outlineRect.x,
                top: outlineRect.y,
                width: outlineRect.width,
                height: outlineRect.height,
              }}
              aria-hidden="true"
            >
              <span className="w95-window-drag-outline__edge w95-window-drag-outline__edge--top" />
              <span className="w95-window-drag-outline__edge w95-window-drag-outline__edge--bottom" />
              <span className="w95-window-drag-outline__edge w95-window-drag-outline__edge--left" />
              <span className="w95-window-drag-outline__edge w95-window-drag-outline__edge--right" />
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
