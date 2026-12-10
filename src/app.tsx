import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { APPS_BY_ID, DESKTOP_APPS, INSTALLED_APPS, type AppId } from './apps/registry'
import {
  DesktopContextMenu,
  type DesktopContextMenuState,
} from './components/desktop-context-menu'
import { DesktopIcon } from './components/desktop-icon'
import { StartMenu } from './components/start-menu'
import { Win95Alert } from './components/win95-alert'
import { Win95Window } from './components/win95-window'
import { useDesktopIcons, type Point, type Rect } from './hooks/use-desktop-icons'
import { useWindowManager } from './hooks/use-window-manager'
import { formatLocalizedTime } from './i18n/format'
import { useI18n } from './i18n/use-i18n'
import { DateTime } from './lib/clock'

function App() {
  const { locale, t } = useI18n()
  const {
    windows,
    activeWindowId,
    startOpen,
    openApp,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximize,
    moveWindow,
    resizeWindow,
    setWindowRect,
    setWindowTitle,
    closeStartMenu,
    toggleStart,
  } = useWindowManager()

  const {
    positions,
    selectedIds,
    autoArrange,
    selectSingle,
    clearSelection,
    selectByRect,
    moveIcons,
    finishDrag,
    lineUpIcons,
    arrangeByName,
    arrangeByType,
    toggleAutoArrange,
  } = useDesktopIcons()

  const workspaceRef = useRef<HTMLDivElement>(null)
  const marqueeOriginRef = useRef<Point | null>(null)
  const iconDragRef = useRef<{
    startX: number
    startY: number
    origins: Record<string, Point>
    moved: boolean
  } | null>(null)

  const [marquee, setMarquee] = useState<Rect | null>(null)
  const [contextMenu, setContextMenu] = useState<DesktopContextMenuState | null>(null)
  const [shutDownAlert, setShutDownAlert] = useState(false)
  const [now, setNow] = useState(() => DateTime.now())

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(DateTime.now())
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  const getWorkspaceSize = useCallback(() => {
    const el = workspaceRef.current
    if (!el) return { width: window.innerWidth, height: window.innerHeight - 28 }
    return { width: el.clientWidth, height: el.clientHeight }
  }, [])

  const handleOpenApp = useCallback(
    (appId: string) => {
      setContextMenu(null)
      openApp(appId)
    },
    [openApp],
  )

  const handleWorkspacePointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) return
      setContextMenu(null)
      closeStartMenu()
      if (event.button !== 0) return

      clearSelection()
      const rect = event.currentTarget.getBoundingClientRect()
      const startX = event.clientX - rect.left
      const startY = event.clientY - rect.top
      marqueeOriginRef.current = { x: startX, y: startY }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    [clearSelection, closeStartMenu],
  )

  const handleWorkspacePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const origin = marqueeOriginRef.current
      if (!origin) return
      const rect = event.currentTarget.getBoundingClientRect()
      const curX = Math.max(0, Math.min(rect.width, event.clientX - rect.left))
      const curY = Math.max(0, Math.min(rect.height, event.clientY - rect.top))
      const x = Math.min(origin.x, curX)
      const y = Math.min(origin.y, curY)
      const width = Math.abs(curX - origin.x)
      const height = Math.abs(curY - origin.y)
      if (width < 3 && height < 3) return

      const nextRect: Rect = { x, y, width, height }
      setMarquee(nextRect)
      selectByRect(nextRect)
    },
    [selectByRect],
  )

  const handleWorkspacePointerUp = useCallback((event: PointerEvent<HTMLDivElement>) => {
    marqueeOriginRef.current = null
    setMarquee(null)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }, [])

  const handleWorkspaceContextMenu = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) return
      event.preventDefault()
      closeStartMenu()
      clearSelection()
      setContextMenu({ kind: 'desktop', x: event.clientX, y: event.clientY })
    },
    [clearSelection, closeStartMenu],
  )

  const handleIconPointerDown = useCallback(
    (appId: AppId, event: PointerEvent<HTMLButtonElement>) => {
      event.stopPropagation()
      setContextMenu(null)
      closeStartMenu()
      if (event.button !== 0) return

      const additive = event.ctrlKey || event.metaKey
      if (additive) {
        selectSingle(appId, true)
        return
      }

      const alreadySelected = selectedIds.has(appId)
      if (!alreadySelected) {
        selectSingle(appId, false)
      }

      const dragIds = alreadySelected ? Array.from(selectedIds) : [appId]
      const origins: Record<string, Point> = {}
      for (const id of dragIds) {
        const pos = positions[id]
        if (pos) origins[id] = { x: pos.x, y: pos.y }
      }

      iconDragRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        origins,
        moved: false,
      }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    [closeStartMenu, positions, selectSingle, selectedIds],
  )

  const handleIconPointerMove = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      const drag = iconDragRef.current
      if (!drag) return
      const dx = event.clientX - drag.startX
      const dy = event.clientY - drag.startY
      if (!drag.moved && Math.hypot(dx, dy) < 4) return

      drag.moved = true
      const { width, height } = getWorkspaceSize()
      moveIcons(drag.origins, dx, dy, width, height)
    },
    [getWorkspaceSize, moveIcons],
  )

  const handleIconPointerUp = useCallback(
    (appId: AppId, event: PointerEvent<HTMLButtonElement>) => {
      const drag = iconDragRef.current
      iconDragRef.current = null
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      if (!drag) return
      if (drag.moved) {
        const { height } = getWorkspaceSize()
        finishDrag(height)
      } else if (!(event.ctrlKey || event.metaKey)) {
        selectSingle(appId, false)
      }
    },
    [finishDrag, getWorkspaceSize, selectSingle],
  )

  const handleIconContextMenu = useCallback(
    (appId: AppId, event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault()
      event.stopPropagation()
      closeStartMenu()
      if (!selectedIds.has(appId)) {
        selectSingle(appId, false)
      }
      setContextMenu({ kind: 'icon', appId, x: event.clientX, y: event.clientY })
    },
    [closeStartMenu, selectSingle, selectedIds],
  )

  const clock = formatLocalizedTime(now, locale)

  return (
    <div className="w95-desktop">
      <div
        ref={workspaceRef}
        className="w95-workspace"
        onPointerDown={handleWorkspacePointerDown}
        onPointerMove={handleWorkspacePointerMove}
        onPointerUp={handleWorkspacePointerUp}
        onPointerCancel={handleWorkspacePointerUp}
        onContextMenu={handleWorkspaceContextMenu}
        role="presentation"
      >
        <div className="w95-desktop-icons">
          {DESKTOP_APPS.map((app) => {
            const pos = positions[app.id] ?? { x: 10, y: 10 }
            return (
              <DesktopIcon
                key={app.id}
                label={t(app.desktopLabelKey ?? app.titleKey)}
                iconSrc={app.iconSrc}
                x={pos.x}
                y={pos.y}
                selected={selectedIds.has(app.id)}
                onPointerDown={(e) => handleIconPointerDown(app.id, e)}
                onPointerMove={handleIconPointerMove}
                onPointerUp={(e) => handleIconPointerUp(app.id, e)}
                onOpen={() => handleOpenApp(app.id)}
                onContextMenu={(e) => handleIconContextMenu(app.id, e)}
              />
            )
          })}
        </div>

        {marquee ? (
          <div
            className="w95-marquee"
            style={{
              left: marquee.x,
              top: marquee.y,
              width: marquee.width,
              height: marquee.height,
            }}
            aria-hidden="true"
          />
        ) : null}

        {windows.map((win) => {
          if (win.minimized) return null
          const app = APPS_BY_ID[win.appId]
          const AppWindow = app.Window
          const smallIcon = app.smallIconSrc ?? app.iconSrc
          const title = win.customTitle ?? t(app.titleKey)
          return (
            <Win95Window
              key={win.windowId}
              title={title}
              iconSrc={app.hideTitleIcon ? undefined : smallIcon}
              x={win.x}
              y={win.y}
              width={win.width}
              height={win.height}
              zIndex={win.zIndex}
              active={win.windowId === activeWindowId}
              maximized={win.maximized}
              resizable={app.resizable}
              minWidth={app.minWidth}
              minHeight={app.minHeight}
              noBodyPadding={app.noBodyPadding}
              hideMinMax={app.hideMinMax}
              onFocus={() => {
                setContextMenu(null)
                focusWindow(win.windowId)
              }}
              onClose={() => closeWindow(win.windowId)}
              onMinimize={() => minimizeWindow(win.windowId)}
              onToggleMaximize={() => toggleMaximize(win.windowId)}
              onMove={(x, y) => moveWindow(win.windowId, x, y)}
              onResize={(x, y, w, h) => setWindowRect(win.windowId, x, y, w, h)}
            >
              <AppWindow
                windowId={win.windowId}
                appId={win.appId}
                close={() => closeWindow(win.windowId)}
                openApp={handleOpenApp}
                setTitle={(nextTitle) => setWindowTitle(win.windowId, nextTitle)}
                resize={(w, h) => resizeWindow(win.windowId, w, h)}
                installedApps={INSTALLED_APPS}
              />
            </Win95Window>
          )
        })}
      </div>

      <DesktopContextMenu
        menu={contextMenu}
        autoArrange={autoArrange}
        onClose={() => setContextMenu(null)}
        onArrangeByName={() => {
          const { height } = getWorkspaceSize()
          arrangeByName(
            (id) => t(APPS_BY_ID[id].desktopLabelKey ?? APPS_BY_ID[id].titleKey),
            height,
          )
        }}
        onArrangeByType={() => {
          const { height } = getWorkspaceSize()
          arrangeByType(height)
        }}
        onToggleAutoArrange={() => {
          const { height } = getWorkspaceSize()
          toggleAutoArrange(height)
        }}
        onLineUpIcons={() => {
          const { width, height } = getWorkspaceSize()
          lineUpIcons(width, height)
        }}
        onNewTextDocument={() => handleOpenApp('notepad')}
        onOpenProperties={() => handleOpenApp('control-panel')}
        onOpenApp={(id) => handleOpenApp(id)}
      />

      <footer
        className="w95-taskbar"
        onMouseDown={() => setContextMenu(null)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="w95-taskbar__start-wrap">
          <button
            type="button"
            className={`w95-start w95-bevel-out${startOpen ? ' w95-start--pressed' : ''}`}
            onClick={() => {
              setContextMenu(null)
              toggleStart()
            }}
          >
            <img src="/icons/start.png" alt="" width={16} height={14} />
            <span>{t('shell.start')}</span>
          </button>
          <StartMenu
            open={startOpen}
            onOpenApp={handleOpenApp}
            onShutDown={() => {
              clearSelection()
              closeStartMenu()
              setContextMenu(null)
              setShutDownAlert(true)
            }}
          />
        </div>

        <div className="w95-taskbar__windows">
          {windows.map((win) => {
            const app = APPS_BY_ID[win.appId]
            const smallIcon = app.smallIconSrc ?? app.iconSrc
            const title = win.customTitle ?? t(app.titleKey)
            const active = win.windowId === activeWindowId
            return (
              <button
                key={win.windowId}
                type="button"
                className={`w95-taskbtn w95-bevel-out${active ? ' w95-taskbtn--active' : ''}`}
                onClick={() => {
                  setContextMenu(null)
                  if (win.minimized || !active) focusWindow(win.windowId)
                  else minimizeWindow(win.windowId)
                }}
              >
                {app.hideTitleIcon ? null : (
                  <img src={smallIcon} alt="" width={16} height={16} />
                )}
                <span>{title}</span>
              </button>
            )
          })}
        </div>

        <div className="w95-system-tray w95-tray">
          <img
            className="w95-system-tray__icon"
            src="/icons/volume-small.png"
            alt=""
            width={16}
            height={16}
          />
          <span className="w95-clock">{clock}</span>
        </div>
      </footer>

      {shutDownAlert ? (
        <Win95Alert
          title={t('shell.shutDownTitle')}
          message={t('shell.shutDownMessage')}
          type="info"
          okLabel={t('common.ok')}
          onClose={() => setShutDownAlert(false)}
        />
      ) : null}
    </div>
  )
}

export default App
