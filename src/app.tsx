import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { APPS_BY_ID, DESKTOP_APPS, INSTALLED_APPS, type AppId } from './apps/registry'
import type { AppLaunchParams } from './apps/types'
import { appIdForFsNode } from './fs/fs-launch'
import { useFs } from './fs/use-fs'
import { BootScreen } from './components/boot-screen'
import {
  DesktopContextMenu,
  type DesktopContextMenuState,
} from './components/desktop-context-menu'
import { DesktopIcon } from './components/desktop-icon'
import { PowerScreen } from './components/power-screen'
import { ShutdownDialog, type ShutDownAction } from './components/shutdown-dialog'
import { StartMenu } from './components/start-menu'
import { VolumePopover } from './components/volume-popover'
import { Win95Window } from './components/win95-window'
import { WindowSwitcher, type SwitcherItem } from './components/window-switcher'
import { useDesktopFsIcons } from './hooks/use-desktop-fs-icons'
import { useDesktopIcons, type Point, type Rect } from './hooks/use-desktop-icons'
import { FS_FOLDER_ID } from './fs'
import { iconSrcForFsNode } from './fs/fs-launch'
import { useWindowManager } from './hooks/use-window-manager'
import { formatLocalizedTime } from './i18n/format'
import { useI18n } from './i18n/use-i18n'
import { DateTime } from './lib/clock'
import { playSound, useAudioSettings } from './lib/sound-engine'
import { getWorkspaceBackgroundStyle } from './theme/display-settings'
import { useDisplay } from './theme/use-display'

type PowerState = 'running' | 'booting' | 'shutdown' | 'msdos'

function App() {
  const { locale, t } = useI18n()
  const { muted } = useAudioSettings()
  const { readNode, createFile, createFolder, moveToTrash, renameNode, trashCount } = useFs()
  const {
    desktopNodes,
    positions: fsIconPositions,
    selectedNodeId,
    selectNode: selectFsNode,
    clearSelection: clearFsSelection,
  } = useDesktopFsIcons()
  const { settings: displaySettings, notifyUserActivity, setSessionActive } = useDisplay()
  const workspaceBackgroundStyle = useMemo(
    () => getWorkspaceBackgroundStyle(displaySettings),
    [displaySettings],
  )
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
  const [shutdownDialogOpen, setShutdownDialogOpen] = useState(false)
  const [powerState, setPowerState] = useState<PowerState>('running')
  const [volumeOpen, setVolumeOpen] = useState(false)
  const [switcher, setSwitcher] = useState<{
    items: SwitcherItem[]
    index: number
  } | null>(null)
  const [now, setNow] = useState(() => DateTime.now())

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(DateTime.now())
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    setSessionActive(powerState === 'running')
  }, [powerState, setSessionActive])

  useEffect(() => {
    if (powerState !== 'running') return
    const mark = () => notifyUserActivity()
    window.addEventListener('pointerdown', mark)
    window.addEventListener('keydown', mark)
    window.addEventListener('wheel', mark)
    return () => {
      window.removeEventListener('pointerdown', mark)
      window.removeEventListener('keydown', mark)
      window.removeEventListener('wheel', mark)
    }
  }, [notifyUserActivity, powerState])

  const orderedSwitcherItems = useMemo<SwitcherItem[]>(() => {
    return [...windows]
      .sort((a, b) => b.zIndex - a.zIndex)
      .map((win) => {
        const app = APPS_BY_ID[win.appId]
        return {
          windowId: win.windowId,
          title: win.customTitle ?? t(app.titleKey),
          iconSrc: app.iconSrc,
        }
      })
  }, [t, windows])

  useEffect(() => {
    if (powerState !== 'running') return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (selectedNodeId && !event.ctrlKey && !event.altKey && !event.metaKey) {
        if (event.key === 'Delete') {
          moveToTrash(selectedNodeId)
          clearFsSelection()
          return
        }
        if (event.key === 'F2') {
          const node = readNode(selectedNodeId)
          const next = window.prompt(t('explorer.renamePrompt'), node?.name ?? '')
          if (next) renameNode(selectedNodeId, next)
          return
        }
      }

      // Ctrl+Esc toggles Start Menu
      if (event.ctrlKey && !event.altKey && event.key === 'Escape') {
        event.preventDefault()
        setContextMenu(null)
        setVolumeOpen(false)
        toggleStart()
        return
      }

      // Alt+F4 or Alt+W closes active window
      if (
        event.altKey &&
        !event.ctrlKey &&
        (event.key === 'F4' || event.key.toLowerCase() === 'w')
      ) {
        if (activeWindowId) {
          event.preventDefault()
          closeWindow(activeWindowId)
        }
        return
      }

      // Alt+Tab or Alt+Q opens / cycles Window Switcher
      if (
        event.altKey &&
        !event.ctrlKey &&
        (event.key === 'Tab' || event.key.toLowerCase() === 'q')
      ) {
        if (orderedSwitcherItems.length === 0) return
        event.preventDefault()
        const delta = event.shiftKey ? -1 : 1
        setSwitcher((prev) => {
          if (!prev) {
            const initialIdx = orderedSwitcherItems.length > 1 ? 1 : 0
            return { items: orderedSwitcherItems, index: initialIdx }
          }
          const len = prev.items.length
          return {
            ...prev,
            index: (prev.index + delta + len) % len,
          }
        })
        return
      }

      if (event.key === 'Escape' && switcher) {
        event.preventDefault()
        setSwitcher(null)
      }
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Alt' && switcher) {
        const target = switcher.items[switcher.index]
        setSwitcher(null)
        if (target) focusWindow(target.windowId)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [
    activeWindowId,
    closeWindow,
    focusWindow,
    orderedSwitcherItems,
    powerState,
    switcher,
    toggleStart,
    clearFsSelection,
    moveToTrash,
    readNode,
    renameNode,
    selectedNodeId,
    t,
  ])

  const getWorkspaceSize = useCallback(() => {
    const el = workspaceRef.current
    if (!el) return { width: window.innerWidth, height: window.innerHeight - 28 }
    return { width: el.clientWidth, height: el.clientHeight }
  }, [])

  const handleOpenApp = useCallback(
    (appId: string, params?: AppLaunchParams) => {
      setContextMenu(null)
      setVolumeOpen(false)
      openApp(appId, params)
    },
    [openApp],
  )

  const handleOpenFsNode = useCallback(
    (nodeId: string) => {
      const node = readNode(nodeId)
      if (!node) return
      setContextMenu(null)
      setVolumeOpen(false)
      if (node.kind === 'folder') {
        openApp('computer', { folderId: node.id })
        return
      }
      const targetApp = appIdForFsNode(node)
      if (targetApp) openApp(targetApp, { fileId: node.id })
    },
    [openApp, readNode],
  )

  const handleConfirmShutdown = useCallback((action: ShutDownAction) => {
    setShutdownDialogOpen(false)
    setVolumeOpen(false)
    setContextMenu(null)
    playSound('shutdown')
    if (action === 'restart') {
      setPowerState('booting')
    } else if (action === 'msdos') {
      setPowerState('msdos')
    } else {
      setPowerState('shutdown')
    }
  }, [])

  const handleBootComplete = useCallback(() => {
    setPowerState('running')
    playSound('startup')
  }, [])

  const handleWorkspacePointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) return
      setContextMenu(null)
      setVolumeOpen(false)
      closeStartMenu()
      if (event.button !== 0) return

      clearSelection()
      clearFsSelection()
      const rect = event.currentTarget.getBoundingClientRect()
      const startX = event.clientX - rect.left
      const startY = event.clientY - rect.top
      marqueeOriginRef.current = { x: startX, y: startY }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    [clearFsSelection, clearSelection, closeStartMenu],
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
      setVolumeOpen(false)
      closeStartMenu()
      clearSelection()
      clearFsSelection()
      setContextMenu({ kind: 'desktop', x: event.clientX, y: event.clientY })
    },
    [clearFsSelection, clearSelection, closeStartMenu],
  )

  const handleFsIconPointerDown = useCallback(
    (nodeId: string, event: PointerEvent<HTMLButtonElement>) => {
      event.stopPropagation()
      setContextMenu(null)
      setVolumeOpen(false)
      closeStartMenu()
      if (event.button !== 0) return
      clearSelection()
      selectFsNode(nodeId, event.ctrlKey || event.metaKey)
    },
    [clearSelection, closeStartMenu, selectFsNode],
  )

  const handleFsIconContextMenu = useCallback(
    (nodeId: string, event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault()
      event.stopPropagation()
      setVolumeOpen(false)
      closeStartMenu()
      clearSelection()
      selectFsNode(nodeId, false)
      setContextMenu({ kind: 'fs', nodeId, x: event.clientX, y: event.clientY })
    },
    [clearSelection, closeStartMenu, selectFsNode],
  )

  const handleIconPointerDown = useCallback(
    (appId: AppId, event: PointerEvent<HTMLButtonElement>) => {
      event.stopPropagation()
      clearFsSelection()
      setContextMenu(null)
      setVolumeOpen(false)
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
    [clearFsSelection, closeStartMenu, positions, selectSingle, selectedIds],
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
      setVolumeOpen(false)
      closeStartMenu()
      if (!selectedIds.has(appId)) {
        selectSingle(appId, false)
      }
      setContextMenu({ kind: 'icon', appId, x: event.clientX, y: event.clientY })
    },
    [closeStartMenu, selectSingle, selectedIds],
  )

  if (powerState === 'booting') {
    return <BootScreen onComplete={handleBootComplete} />
  }

  if (powerState === 'shutdown' || powerState === 'msdos') {
    return <PowerScreen mode={powerState} onPowerOn={() => setPowerState('booting')} />
  }

  const clock = formatLocalizedTime(now, locale)

  return (
    <div className="w95-desktop">
      <div
        ref={workspaceRef}
        className="w95-workspace"
        style={workspaceBackgroundStyle}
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
            const iconSrc = app.iconSrc
            return (
              <DesktopIcon
                key={app.id}
                label={t(app.desktopLabelKey ?? app.titleKey)}
                iconSrc={iconSrc}
                iconClassName={
                  app.id === 'recycle' && trashCount > 0 ? 'w95-desktop-icon__img--full' : undefined
                }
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
          {desktopNodes.map((node) => {
            const pos = fsIconPositions[node.id] ?? { x: 10, y: 10 }
            return (
              <DesktopIcon
                key={node.id}
                label={node.name}
                iconSrc={iconSrcForFsNode(node)}
                x={pos.x}
                y={pos.y}
                selected={selectedNodeId === node.id}
                onPointerDown={(e) => handleFsIconPointerDown(node.id, e)}
                onPointerMove={() => {}}
                onPointerUp={() => {}}
                onOpen={() => handleOpenFsNode(node.id)}
                onContextMenu={(e) => handleFsIconContextMenu(node.id, e)}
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
                setVolumeOpen(false)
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
                launchParams={win.launchParams}
                close={() => closeWindow(win.windowId)}
                openApp={handleOpenApp}
                openFsNode={handleOpenFsNode}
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
        onNewTextDocument={() => {
          const node = createFile({
            parentId: FS_FOLDER_ID.DESKTOP,
            name: locale === 'ko' ? '새 텍스트 문서.txt' : 'New Text Document.txt',
            kind: 'text',
            content: '',
          })
          if (node) handleOpenApp('notepad', { fileId: node.id })
        }}
        onNewFolder={() => {
          createFolder(
            FS_FOLDER_ID.DESKTOP,
            locale === 'ko' ? '새 폴더' : 'New Folder',
          )
        }}
        onOpenProperties={() => {
          if (contextMenu?.kind === 'icon' && contextMenu.appId === 'computer') {
            handleOpenApp('system-properties')
          } else {
            handleOpenApp('display-properties')
          }
        }}
        onOpenApp={(id) => handleOpenApp(id)}
        onOpenFsNode={handleOpenFsNode}
        onFsDelete={(nodeId) => moveToTrash(nodeId)}
        onFsRename={(nodeId) => {
          const node = readNode(nodeId)
          const next = window.prompt(t('explorer.renamePrompt'), node?.name ?? '')
          if (next) renameNode(nodeId, next)
        }}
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
              setVolumeOpen(false)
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
              setVolumeOpen(false)
              setShutdownDialogOpen(true)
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
                  setVolumeOpen(false)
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
          <button
            type="button"
            className="w95-tray-btn"
            aria-label={t('tray.volume')}
            title={t('tray.volume')}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => {
              closeStartMenu()
              setVolumeOpen((open) => !open)
            }}
          >
            <img
              className="w95-system-tray__icon"
              src="/icons/volume-small.png"
              alt=""
              width={16}
              height={16}
            />
            {muted ? <span className="w95-tray-mute-slash" aria-hidden="true" /> : null}
          </button>
          <button
            type="button"
            className="w95-clock-btn"
            title={t('app.dateTime.title')}
            onDoubleClick={() => handleOpenApp('date-time')}
          >
            <span className="w95-clock">{clock}</span>
          </button>

          <VolumePopover open={volumeOpen} onClose={() => setVolumeOpen(false)} />
        </div>
      </footer>

      <ShutdownDialog
        open={shutdownDialogOpen}
        onConfirm={handleConfirmShutdown}
        onCancel={() => setShutdownDialogOpen(false)}
        onHelp={() => {
          setShutdownDialogOpen(false)
          handleOpenApp('help')
        }}
      />

      {switcher ? (
        <WindowSwitcher
          items={switcher.items}
          selectedIndex={switcher.index}
          onSelect={(windowId) => {
            setSwitcher(null)
            focusWindow(windowId)
          }}
        />
      ) : null}
    </div>
  )
}

export default App
