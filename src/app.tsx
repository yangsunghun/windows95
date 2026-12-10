import { useEffect, useState } from 'react'
import { APPS_BY_ID, DESKTOP_APPS, INSTALLED_APPS } from './apps/registry'
import { DesktopIcon } from './components/desktop-icon'
import { StartMenu } from './components/start-menu'
import { Win95Alert } from './components/win95-alert'
import { Win95Window } from './components/win95-window'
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
    selectedDesktopIcon,
    openApp,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximize,
    moveWindow,
    resizeWindow,
    setWindowRect,
    setWindowTitle,
    clearDesktopSelection,
    toggleStart,
    setSelectedDesktopIcon,
  } = useWindowManager()

  const [shutDownAlert, setShutDownAlert] = useState(false)
  const [now, setNow] = useState(() => DateTime.now())

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(DateTime.now())
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  const clock = formatLocalizedTime(now, locale)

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
              label={t(app.desktopLabelKey ?? app.titleKey)}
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
              onFocus={() => focusWindow(win.windowId)}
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
                openApp={openApp}
                setTitle={(nextTitle) => setWindowTitle(win.windowId, nextTitle)}
                resize={(w, h) => resizeWindow(win.windowId, w, h)}
                installedApps={INSTALLED_APPS}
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
            <span>{t('shell.start')}</span>
          </button>
          <StartMenu
            open={startOpen}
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
            const title = win.customTitle ?? t(app.titleKey)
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
