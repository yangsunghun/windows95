import { useEffect, useState } from 'react'
import { APPS_BY_ID, DESKTOP_APPS, START_MENU_APPS } from './apps/registry'
import { DesktopIcon } from './components/desktop-icon'
import { StartMenu } from './components/start-menu'
import { Win95Alert } from './components/win95-alert'
import { Win95Window } from './components/win95-window'
import { useWindowManager } from './hooks/use-window-manager'
import { DateTime, formatTaskbarTime } from './lib/clock'

function App() {
  const {
    windows,
    activeWindowId,
    startOpen,
    selectedDesktopIcon,
    openApp,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximize,
    moveWindow,
    setWindowTitle,
    clearDesktopSelection,
    toggleStart,
    setSelectedDesktopIcon,
  } = useWindowManager()

  const [shutDownAlert, setShutDownAlert] = useState(false)
  const [clock, setClock] = useState(() => formatTaskbarTime(DateTime.now()))

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(formatTaskbarTime(DateTime.now()))
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="w95-desktop">
      <div
        className="w95-workspace"
        onMouseDown={() => clearDesktopSelection()}
        role="presentation"
      >
        <div className="w95-desktop-icons" onMouseDown={(e) => e.stopPropagation()}>
          {DESKTOP_APPS.map((app) => (
            <DesktopIcon
              key={app.id}
              label={app.desktopLabel ?? app.title}
              iconSrc={app.iconSrc}
              selected={selectedDesktopIcon === app.id}
              onSelect={() => setSelectedDesktopIcon(app.id)}
              onOpen={() => openApp(app.id)}
            />
          ))}
        </div>

        {windows.map((win) => {
          if (win.minimized) return null
          const app = APPS_BY_ID[win.appId]
          const AppWindow = app.Window
          const smallIcon = app.smallIconSrc ?? app.iconSrc
          return (
            <Win95Window
              key={win.windowId}
              title={win.title}
              iconSrc={smallIcon}
              x={win.x}
              y={win.y}
              width={win.width}
              height={win.height}
              zIndex={win.zIndex}
              active={win.windowId === activeWindowId}
              maximized={win.maximized}
              noBodyPadding={app.noBodyPadding}
              onFocus={() => focusWindow(win.windowId)}
              onClose={() => closeWindow(win.windowId)}
              onMinimize={() => minimizeWindow(win.windowId)}
              onToggleMaximize={() => toggleMaximize(win.windowId)}
              onMove={(x, y) => moveWindow(win.windowId, x, y)}
            >
              <AppWindow
                windowId={win.windowId}
                appId={win.appId}
                close={() => closeWindow(win.windowId)}
                openApp={openApp}
                setTitle={(title) => setWindowTitle(win.windowId, title)}
              />
            </Win95Window>
          )
        })}
      </div>

      <footer className="w95-taskbar">
        <div className="w95-taskbar__start-wrap">
          <button
            type="button"
            className={`w95-start w95-bevel-out${startOpen ? ' w95-start--pressed' : ''}`}
            onClick={toggleStart}
          >
            <img src="/icons/start.png" alt="" width={16} height={14} />
            <span>Start</span>
          </button>
          <StartMenu
            open={startOpen}
            apps={START_MENU_APPS}
            onOpenApp={openApp}
            onShutDown={() => {
              clearDesktopSelection()
              setShutDownAlert(true)
            }}
          />
        </div>

        <div className="w95-taskbar__windows">
          {windows.map((win) => {
            const app = APPS_BY_ID[win.appId]
            const smallIcon = app.smallIconSrc ?? app.iconSrc
            const active = win.windowId === activeWindowId
            return (
              <button
                key={win.windowId}
                type="button"
                className={`w95-taskbtn w95-bevel-out${active ? ' w95-taskbtn--active' : ''}`}
                onClick={() => {
                  if (win.minimized || !active) focusWindow(win.windowId)
                  else minimizeWindow(win.windowId)
                }}
              >
                <img src={smallIcon} alt="" width={16} height={16} />
                <span>{win.title}</span>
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
          title="Shut Down Windows"
          message="It's now safe to turn off your computer."
          type="info"
          onClose={() => setShutDownAlert(false)}
        />
      ) : null}
    </div>
  )
}

export default App
