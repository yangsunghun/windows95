import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { APPS_BY_ID, DESKTOP_APPS, INSTALLED_APPS, isAppId, type AppId } from './apps/registry'
import type { AppLaunchParams, AppModule } from './apps/types'
import { appIdForFsNode } from './fs/fs-launch'
import {
  clearFsClipboard,
  isNodeCut,
  setFsClipboard,
  useFsClipboard,
} from './fs/fs-clipboard'
import { useFs } from './fs/use-fs'
import { BootScreen } from './components/boot-screen'
import {
  DesktopContextMenu,
  type DesktopContextMenuState,
} from './components/desktop-context-menu'
import { DesktopIcon } from './components/desktop-icon'
import { FsMoveErrorAlert } from './components/fs-move-error-alert'
import { PowerScreen } from './components/power-screen'
import { ShutdownDialog, type ShutDownAction } from './components/shutdown-dialog'
import { StartMenu } from './components/start-menu'
import { VolumePopover } from './components/volume-popover'
import { Win95RenameDialog } from './components/win95-rename-dialog'
import { Win95Window } from './components/win95-window'
import {
  WindowSystemMenu,
  type WindowSystemMenuState,
} from './components/window-system-menu'
import { WindowSwitcher, type SwitcherItem } from './components/window-switcher'
import {
  WindowZoomRectLayer,
  type WindowZoomAnimation,
  type ZoomRectBox,
} from './components/window-zoom-rect'
import { clampDesktopPoint, useDesktopFsIcons } from './hooks/use-desktop-fs-icons'
import { clearFsDropHighlight, paintFsDropHighlight, readFsPointerDrop } from './fs/drop-target'
import { useDesktopIcons, DESKTOP_ICON_HEIGHT, DESKTOP_ICON_WIDTH, type Point, type Rect } from './hooks/use-desktop-icons'
import { FS_FOLDER_ID } from './fs'
import { iconSrcForFsNode } from './fs/fs-launch'
import { useWindowManager, type ManagedWindow } from './hooks/use-window-manager'
import { formatLocalizedTime } from './i18n/format'
import { useI18n } from './i18n/use-i18n'
import { getAppLaunchDelay, scheduleWithBusy } from './lib/busy-cursor'
import { DateTime } from './lib/clock'
import { recordRecentDoc } from './lib/recent-docs'
import { findSpatialNeighbor, isNavDirection, type SpatialItem } from './lib/spatial-nav'
import { playSound, useAudioSettings } from './lib/sound-engine'
import { useTaskbarSettings } from './lib/taskbar-settings'
import {
  DESKTOP_AREA_PRESETS,
  getWorkspaceBackgroundStyle,
} from './theme/display-settings'
import { useDisplay } from './theme/use-display'

type PowerState = 'running' | 'booting' | 'shutdown' | 'msdos'

const QL_STORAGE_KEY = 'w95.quicklaunch.v1'
const TASKBAR_ROWS_STORAGE_KEY = 'w95.taskbar.rows.v1'
const TASKBAR_BASE_HEIGHT = 28
const TASKBAR_ROW_STEP = 24
const QL_DEFAULT_WIDTH = 72

function loadTaskbarRows(): number {
  try {
    const raw = window.localStorage.getItem(TASKBAR_ROWS_STORAGE_KEY)
    if (!raw) return 1
    const n = Number(raw)
    if (Number.isFinite(n) && n >= 1 && n <= 12) return Math.round(n)
  } catch {
    // ignore
  }
  return 1
}

function getMaxTaskbarRows(): number {
  const maxPx = Math.floor(window.innerHeight * 0.5)
  return Math.max(1, Math.floor((maxPx - (TASKBAR_BASE_HEIGHT - TASKBAR_ROW_STEP)) / TASKBAR_ROW_STEP))
}

function taskbarHeightForRows(rows: number): number {
  return TASKBAR_BASE_HEIGHT + Math.max(0, rows - 1) * TASKBAR_ROW_STEP
}
const QL_MIN_WIDTH = 16
const QL_ITEM_SLOT = 23
const QL_ITEM_IDS = ['ie', 'show-desktop', 'computer'] as const
type QuickLaunchItemId = (typeof QL_ITEM_IDS)[number]

function renderQuickLaunchIcon(id: QuickLaunchItemId) {
  if (id === 'ie') {
    return <img src="/icons/ie-small.png" alt="" width={16} height={16} draggable={false} />
  }
  if (id === 'show-desktop') {
    return <ShowDesktopIcon />
  }
  return <img src="/icons/computer-small.png" alt="" width={16} height={16} draggable={false} />
}

type QuickLaunchSide = 'left' | 'right'
type QuickLaunchDock = 'inline' | 'top' | 'bottom'
type QuickLaunchLayout = { width: number; side: QuickLaunchSide; dock: QuickLaunchDock }

function loadQuickLaunchLayout(): QuickLaunchLayout {
  try {
    const raw = window.localStorage.getItem(QL_STORAGE_KEY)
    if (!raw) return { width: QL_DEFAULT_WIDTH, side: 'left', dock: 'inline' }
    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw) as Partial<QuickLaunchLayout>
      const width =
        typeof parsed.width === 'number' &&
        Number.isFinite(parsed.width) &&
        parsed.width >= QL_MIN_WIDTH &&
        parsed.width <= 3000
          ? Math.round(parsed.width)
          : QL_DEFAULT_WIDTH
      const side: QuickLaunchSide = parsed.side === 'right' ? 'right' : 'left'
      const dock: QuickLaunchDock =
        parsed.dock === 'bottom' || parsed.dock === 'top' ? parsed.dock : 'inline'
      return { width, side, dock }
    }
    const n = Number(raw)
    if (Number.isFinite(n) && n >= QL_MIN_WIDTH && n <= 3000) {
      return { width: Math.round(n), side: 'left', dock: 'inline' }
    }
  } catch {
    // ignore
  }
  return { width: QL_DEFAULT_WIDTH, side: 'left', dock: 'inline' }
}

function saveQuickLaunchLayout(layout: QuickLaunchLayout): void {
  try {
    window.localStorage.setItem(QL_STORAGE_KEY, JSON.stringify(layout))
  } catch {
    // ignore
  }
}

function ChevronDoubleRightIcon() {
  return (
    <svg width="7" height="7" viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
      <path
        fill="currentColor"
        d="M0 1h1v1H0V1zm1 1h1v1H1V2zm1 1h1v1H2V3zM1 4h1v1H1V4zM0 5h1v1H0V5zm4-4h1v1H4V1zm1 1h1v1H5V2zm1 1h1v1H6V3zM5 4h1v1H5V4zM4 5h1v1H4V5z"
      />
    </svg>
  )
}

function ShowDesktopIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      {/* Desk blotter (teal mat with dark outline & bevel) */}
      <rect x="1" y="7" width="14" height="8" fill="#808080" />
      <rect x="2" y="8" width="12" height="6" fill="#008080" />
      <rect x="1" y="14" width="14" height="1" fill="#000000" />
      <rect x="14" y="7" width="1" height="8" fill="#000000" />
      <rect x="2" y="8" width="11" height="1" fill="#00a0a0" />
      {/* White notepad sheet on blotter */}
      <rect x="3" y="2" width="8" height="10" fill="#ffffff" />
      <rect x="2" y="2" width="1" height="10" fill="#808080" />
      <rect x="3" y="1" width="8" height="1" fill="#808080" />
      <rect x="11" y="2" width="1" height="10" fill="#000000" />
      <rect x="3" y="12" width="9" height="1" fill="#000000" />
      {/* Notepad top header bar & ruled lines */}
      <rect x="3" y="2" width="8" height="2" fill="#000080" />
      <rect x="4" y="5" width="6" height="1" fill="#c0c0c0" />
      <rect x="4" y="7" width="5" height="1" fill="#c0c0c0" />
      <rect x="4" y="9" width="4" height="1" fill="#c0c0c0" />
      {/* Diagonal yellow pencil */}
      <rect x="13" y="3" width="2" height="2" fill="#ff8080" />
      <rect x="12" y="4" width="2" height="2" fill="#ffff00" />
      <rect x="11" y="5" width="2" height="2" fill="#ffff00" />
      <rect x="10" y="6" width="2" height="2" fill="#ffff00" />
      <rect x="9" y="7" width="2" height="2" fill="#ffff00" />
      <rect x="8" y="8" width="2" height="2" fill="#ffff00" />
      <rect x="7" y="9" width="2" height="2" fill="#c08000" />
      <rect x="7" y="10" width="1" height="1" fill="#000000" />
    </svg>
  )
}

function WindowAppSlot({
  win,
  AppWindow,
  closeWindow,
  openApp,
  openFsNode,
  setWindowTitle,
  resizeWindow,
}: {
  win: ManagedWindow
  AppWindow: AppModule['Window']
  closeWindow: (windowId: string) => void
  openApp: (appId: string, params?: AppLaunchParams) => void
  openFsNode: (nodeId: string) => void
  setWindowTitle: (windowId: string, title: string) => void
  resizeWindow: (windowId: string, width: number, height: number) => void
}) {
  const handleClose = useCallback(() => closeWindow(win.windowId), [closeWindow, win.windowId])
  const handleSetTitle = useCallback(
    (nextTitle: string) => setWindowTitle(win.windowId, nextTitle),
    [setWindowTitle, win.windowId],
  )
  const handleResize = useCallback(
    (w: number, h: number) => resizeWindow(win.windowId, w, h),
    [resizeWindow, win.windowId],
  )

  return (
    <AppWindow
      windowId={win.windowId}
      appId={win.appId}
      launchParams={win.launchParams}
      close={handleClose}
      openApp={openApp}
      openFsNode={openFsNode}
      setTitle={handleSetTitle}
      resize={handleResize}
      installedApps={INSTALLED_APPS}
    />
  )
}

function App() {
  const { locale, t } = useI18n()
  const { muted } = useAudioSettings()
  const taskbarSettings = useTaskbarSettings()
  const {
    readNode,
    createFile,
    createFolder,
    moveNode: moveFsNode,
    copyNode: copyFsNode,
    moveToTrash,
    renameNode,
    trashCount,
  } = useFs()
  const fsClipboard = useFsClipboard()
  const workspaceRef = useRef<HTMLDivElement>(null)
  const pendingLaunchesRef = useRef<Set<string>>(new Set())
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
  const [workspaceSize, setWorkspaceSize] = useState(() => ({
    width: window.innerWidth,
    height: Math.max(200, window.innerHeight - 28),
  }))

  useEffect(() => {
    const updateSize = () => {
      const el = workspaceRef.current
      setWorkspaceSize({
        width: el?.clientWidth || window.innerWidth,
        height: el?.clientHeight || Math.max(200, window.innerHeight - 28),
      })
    }
    updateSize()
    const el = workspaceRef.current
    const observer = el && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null
    if (el && observer) observer.observe(el)
    window.addEventListener('resize', updateSize)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', updateSize)
    }
  }, [])

  const {
    desktopNodes,
    positions: fsIconPositions,
    selectedNodeId,
    selectedNodeIds,
    selectNode: selectFsNode,
    selectByRect: selectFsByRect,
    clearSelection: clearFsSelection,
    placeNodes: placeFsNodes,
  } = useDesktopFsIcons({
    occupied: Object.values(positions),
    workspaceWidth: workspaceSize.width,
    workspaceHeight: workspaceSize.height,
  })
  const {
    settings: displaySettings,
    commitSettings: commitDisplaySettings,
    notifyUserActivity,
    setSessionActive,
  } = useDisplay()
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
    blurWindows,
    closeWindow,
    closeAllWindows,
    resetSessionWindows,
    minimizeWindow,
    minimizeAllWindows,
    restoreWindows,
    restoreWindow,
    maximizeWindow,
    toggleMaximize,
    moveWindow,
    resizeWindow,
    setWindowRect,
    setWindowTitle,
    closeStartMenu,
    toggleStart,
  } = useWindowManager()

  const marqueeOriginRef = useRef<Point | null>(null)
  const iconDragRef = useRef<{
    startX: number
    startY: number
    origins: Record<string, Point>
    moved: boolean
  } | null>(null)
  const fsDragRef = useRef<{
    nodeId: string
    nodeIds: string[]
    startX: number
    startY: number
    origins: Record<string, Point>
    moved: boolean
  } | null>(null)

  const [marquee, setMarquee] = useState<Rect | null>(null)
  const [focusedDesktopTarget, setFocusedDesktopTarget] = useState<
    { kind: 'app'; id: AppId } | { kind: 'fs'; id: string } | null
  >(null)
  const [contextMenu, setContextMenu] = useState<DesktopContextMenuState | null>(null)
  const [systemMenu, setSystemMenu] = useState<WindowSystemMenuState | null>(null)
  const [keyboardWindowAction, setKeyboardWindowAction] = useState<{
    windowId: string
    kind: 'move' | 'size'
    token: number
  } | null>(null)
  const [zoomAnimations, setZoomAnimations] = useState<WindowZoomAnimation[]>([])
  const zoomSeqRef = useRef(0)
  const kbActionSeqRef = useRef(0)
  const showDesktopSnapshotRef = useRef<string[] | null>(null)
  const pendingZoomCallbacksRef = useRef<Map<number, { windowId: string; onDone?: () => void }>>(
    new Map(),
  )
  const zoomingWindowIdsRef = useRef<Set<string>>(new Set())
  const [shutdownDialogOpen, setShutdownDialogOpen] = useState(false)
  const [taskbarRows, setTaskbarRows] = useState<number>(loadTaskbarRows)
  const [taskbarOutlineHeight, setTaskbarOutlineHeight] = useState<number | null>(null)
  const taskbarResizeRef = useRef<{ originRows: number; nextRows: number; moved: boolean } | null>(
    null,
  )
  const [qlLayout, setQlLayout] = useState<QuickLaunchLayout>(loadQuickLaunchLayout)
  const [qlOverflowPos, setQlOverflowPos] = useState<{ left: number; top: number } | null>(null)
  const rebarRef = useRef<HTMLDivElement>(null)
  const qlDragCleanupRef = useRef<(() => void) | null>(null)
  const qlResizeRef = useRef<{
    handle: 'first' | 'middle' | 'stacked-top' | 'stacked-bottom'
    startX: number
    startY: number
    originWidth: number
    originSide: QuickLaunchSide
    originDock: QuickLaunchDock
    layout: QuickLaunchLayout
    swapped: boolean
  } | null>(null)
  const qlOverflowRef = useRef<HTMLUListElement>(null)
  const [powerState, setPowerState] = useState<PowerState>('running')
  const [volumeOpen, setVolumeOpen] = useState(false)
  const [quickResPos, setQuickResPos] = useState<{ left: number; top: number } | null>(null)
  const quickResRef = useRef<HTMLUListElement>(null)
  const [dropHover, setDropHover] = useState<string | null>(null)
  const [dragGhosts, setDragGhosts] = useState<
    { key: string; iconSrc: string; name: string; x: number; y: number }[]
  >([])
  const [moveErrorName, setMoveErrorName] = useState<string | null>(null)
  const [renameTargetId, setRenameTargetId] = useState<string | null>(null)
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

  const taskbarHeight = taskbarHeightForRows(taskbarRows)

  useEffect(() => {
    document.documentElement.style.setProperty('--w95-taskbar-height', `${taskbarHeight}px`)
  }, [taskbarHeight])

  useEffect(() => {
    const onResize = () => {
      const maxRows = getMaxTaskbarRows()
      setTaskbarRows((prev) => (prev > maxRows ? maxRows : prev))
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    return () => {
      qlDragCleanupRef.current?.()
    }
  }, [])

  // Allow pressing Escape during wireframe taskbar resize to cancel (authentic Win95 behavior)
  useEffect(() => {
    if (taskbarOutlineHeight === null) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      taskbarResizeRef.current = null
      setTaskbarOutlineHeight(null)
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [taskbarOutlineHeight])

  useEffect(() => {
    setSessionActive(powerState === 'running')
  }, [powerState, setSessionActive])

  useEffect(() => {
    if (!quickResPos) return
    const onPointerDown = (event: globalThis.PointerEvent) => {
      const target = event.target as HTMLElement | null
      if (!target) return
      if (quickResRef.current?.contains(target)) return
      if (target.closest('.w95-tray-display-btn')) return
      setQuickResPos(null)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setQuickResPos(null)
    }
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [quickResPos])

  useEffect(() => {
    if (!qlOverflowPos) return
    const onPointerDown = (event: globalThis.PointerEvent) => {
      const target = event.target as HTMLElement | null
      if (!target) return
      if (qlOverflowRef.current?.contains(target)) return
      if (target.closest('.w95-ql-chevron')) return
      setQlOverflowPos(null)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setQlOverflowPos(null)
    }
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [qlOverflowPos])

  const getTaskbarButtonRect = useCallback((windowId: string): ZoomRectBox => {
    const btn = document.querySelector<HTMLElement>(`[data-taskbtn-id="${windowId}"]`)
    if (btn) {
      const r = btn.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) {
        return {
          x: Math.round(r.left),
          y: Math.round(r.top),
          width: Math.round(r.width),
          height: Math.round(r.height),
        }
      }
    }
    return {
      x: 72,
      y: Math.max(0, window.innerHeight - 25),
      width: 150,
      height: 22,
    }
  }, [])

  const getWindowTitlebarRect = useCallback(
    (win: ManagedWindow, overrideMaximized?: boolean): ZoomRectBox => {
      if (!win.minimized && overrideMaximized === undefined) {
        const bar = document.querySelector<HTMLElement>(`[data-titlebar-for="${win.windowId}"]`)
        if (bar) {
          const r = bar.getBoundingClientRect()
          if (r.width > 0 && r.height > 0) {
            return {
              x: Math.round(r.left),
              y: Math.round(r.top),
              width: Math.round(r.width),
              height: Math.round(r.height),
            }
          }
        }
      }
      const ws = workspaceRef.current?.getBoundingClientRect()
      const wsLeft = ws?.left ?? 0
      const wsTop = ws?.top ?? 0
      const wsWidth = ws?.width ?? window.innerWidth
      const isMax = overrideMaximized ?? win.maximized
      if (isMax) {
        return {
          x: Math.round(wsLeft + 2),
          y: Math.round(wsTop + 2),
          width: Math.max(160, Math.round(wsWidth - 4)),
          height: 18,
        }
      }
      return {
        x: Math.round(wsLeft + win.x + 3),
        y: Math.round(wsTop + win.y + 3),
        width: Math.max(154, Math.round(win.width - 6)),
        height: 18,
      }
    },
    [],
  )

  const startZoomAnimation = useCallback(
    (
      windowId: string,
      from: ZoomRectBox,
      to: ZoomRectBox,
      meta: { title: string; iconSrc?: string; active: boolean },
      onDone?: () => void,
    ) => {
      const id = ++zoomSeqRef.current
      zoomingWindowIdsRef.current.add(windowId)
      pendingZoomCallbacksRef.current.set(id, { windowId, onDone })
      setZoomAnimations((prev) => [
        ...prev,
        { id, from, to, title: meta.title, iconSrc: meta.iconSrc, active: meta.active },
      ])
    },
    [],
  )

  const handleZoomComplete = useCallback((id: number) => {
    setZoomAnimations((prev) => prev.filter((item) => item.id !== id))
    const entry = pendingZoomCallbacksRef.current.get(id)
    if (entry) {
      pendingZoomCallbacksRef.current.delete(id)
      zoomingWindowIdsRef.current.delete(entry.windowId)
      entry.onDone?.()
    }
  }, [])

  const handleMinimizeWindow = useCallback(
    (windowId: string) => {
      if (zoomingWindowIdsRef.current.has(windowId)) return
      const win = windows.find((w) => w.windowId === windowId)
      if (!win || win.minimized) return
      const app = APPS_BY_ID[win.appId]
      const title = win.customTitle ?? t(app.titleKey)
      const iconSrc = app.hideTitleIcon ? undefined : (app.smallIconSrc ?? app.iconSrc)
      const from = getWindowTitlebarRect(win)
      const to = getTaskbarButtonRect(windowId)
      setSystemMenu(null)
      minimizeWindow(windowId)
      startZoomAnimation(windowId, from, to, {
        title,
        iconSrc,
        active: win.windowId === activeWindowId,
      })
    },
    [
      activeWindowId,
      getTaskbarButtonRect,
      getWindowTitlebarRect,
      minimizeWindow,
      startZoomAnimation,
      t,
      windows,
    ],
  )

  const handleToggleMaximize = useCallback(
    (windowId: string) => {
      if (zoomingWindowIdsRef.current.has(windowId)) return
      const win = windows.find((w) => w.windowId === windowId)
      if (!win) return
      const app = APPS_BY_ID[win.appId]
      if (!app.resizable || app.hideMinMax) return
      const title = win.customTitle ?? t(app.titleKey)
      const iconSrc = app.hideTitleIcon ? undefined : (app.smallIconSrc ?? app.iconSrc)
      const from = getWindowTitlebarRect(win)
      const to = getWindowTitlebarRect(win, !win.maximized)
      setSystemMenu(null)
      startZoomAnimation(windowId, from, to, { title, iconSrc, active: true }, () => {
        toggleMaximize(windowId)
      })
    },
    [getWindowTitlebarRect, startZoomAnimation, t, toggleMaximize, windows],
  )

  const handleRestoreWindow = useCallback(
    (windowId: string, mode: 'restore' | 'focus' | 'maximize' = 'restore') => {
      if (zoomingWindowIdsRef.current.has(windowId)) return
      const win = windows.find((w) => w.windowId === windowId)
      if (!win) return
      setSystemMenu(null)
      const app = APPS_BY_ID[win.appId]
      const title = win.customTitle ?? t(app.titleKey)
      const iconSrc = app.hideTitleIcon ? undefined : (app.smallIconSrc ?? app.iconSrc)
      if (!win.minimized) {
        if (mode === 'maximize' && !win.maximized) {
          const from = getWindowTitlebarRect(win)
          const to = getWindowTitlebarRect(win, true)
          startZoomAnimation(windowId, from, to, { title, iconSrc, active: true }, () => {
            maximizeWindow(windowId)
          })
        } else if (mode === 'restore' && win.maximized) {
          const from = getWindowTitlebarRect(win)
          const to = getWindowTitlebarRect(win, false)
          startZoomAnimation(windowId, from, to, { title, iconSrc, active: true }, () => {
            restoreWindow(windowId)
          })
        } else {
          focusWindow(windowId)
        }
        return
      }
      const from = getTaskbarButtonRect(windowId)
      const targetMaximized = mode === 'maximize' ? true : win.maximized
      const to = getWindowTitlebarRect(win, targetMaximized)
      startZoomAnimation(
        windowId,
        from,
        to,
        { title, iconSrc, active: true },
        () => {
          if (mode === 'maximize') maximizeWindow(windowId)
          else focusWindow(windowId)
        },
      )
    },
    [
      focusWindow,
      getTaskbarButtonRect,
      getWindowTitlebarRect,
      maximizeWindow,
      restoreWindow,
      startZoomAnimation,
      t,
      windows,
    ],
  )

  const handleShowDesktop = useCallback(() => {
    setContextMenu(null)
    setSystemMenu(null)
    setVolumeOpen(false)
    closeStartMenu()

    const visible = windows.filter((w) => !w.minimized)
    if (visible.length > 0) {
      showDesktopSnapshotRef.current = visible.map((w) => w.windowId)
      const topWin = visible.reduce((a, b) => (a.zIndex > b.zIndex ? a : b))
      const app = APPS_BY_ID[topWin.appId]
      const title = topWin.customTitle ?? t(app.titleKey)
      const iconSrc = app.hideTitleIcon ? undefined : (app.smallIconSrc ?? app.iconSrc)
      const from = getWindowTitlebarRect(topWin)
      const to = getTaskbarButtonRect(topWin.windowId)
      minimizeAllWindows()
      startZoomAnimation(topWin.windowId, from, to, {
        title,
        iconSrc,
        active: topWin.windowId === activeWindowId,
      })
      return
    }

    const snapshot = showDesktopSnapshotRef.current
    if (snapshot && snapshot.length > 0) {
      const toRestore = windows.filter((w) => snapshot.includes(w.windowId) && w.minimized)
      showDesktopSnapshotRef.current = null
      if (toRestore.length === 0) return
      const topWin = toRestore.reduce((a, b) => (a.zIndex > b.zIndex ? a : b))
      const app = APPS_BY_ID[topWin.appId]
      const title = topWin.customTitle ?? t(app.titleKey)
      const iconSrc = app.hideTitleIcon ? undefined : (app.smallIconSrc ?? app.iconSrc)
      const from = getTaskbarButtonRect(topWin.windowId)
      const to = getWindowTitlebarRect(topWin, topWin.maximized)
      const ids = toRestore.map((w) => w.windowId)
      startZoomAnimation(topWin.windowId, from, to, { title, iconSrc, active: true }, () => {
        restoreWindows(ids)
      })
    }
  }, [
    activeWindowId,
    closeStartMenu,
    getTaskbarButtonRect,
    getWindowTitlebarRect,
    minimizeAllWindows,
    restoreWindows,
    startZoomAnimation,
    t,
    windows,
  ])

  const handleOpenApp = useCallback(
    (appId: string, params?: AppLaunchParams) => {
      setContextMenu(null)
      setSystemMenu(null)
      setVolumeOpen(false)
      closeStartMenu()

      const appMeta = isAppId(appId) ? APPS_BY_ID[appId] : null
      const existingWin = windows.find((w) => {
        if (w.appId !== appId) return false
        if (params?.fileId) return w.launchParams?.fileId === params.fileId
        if (params?.folderId && appId === 'computer') {
          return w.launchParams?.folderId === params.folderId && !w.launchParams?.fileId
        }
        return (
          !appMeta?.allowMultiple &&
          !params?.fileId &&
          !params?.folderId &&
          !w.launchParams?.fileId &&
          !w.launchParams?.folderId
        )
      })

      if (existingWin) {
        if (existingWin.minimized) {
          handleRestoreWindow(existingWin.windowId, 'focus')
        } else {
          openApp(appId, params)
        }
        return
      }

      const launchKey = `${appId}:${params?.fileId ?? ''}:${params?.folderId ?? ''}`
      if (pendingLaunchesRef.current.has(launchKey)) return
      pendingLaunchesRef.current.add(launchKey)

      scheduleWithBusy('appstarting', getAppLaunchDelay(appId), () => {
        pendingLaunchesRef.current.delete(launchKey)
        openApp(appId, params)
      })
    },
    [closeStartMenu, handleRestoreWindow, openApp, windows],
  )

  const handleOpenFsNode = useCallback(
    (nodeId: string) => {
      const node = readNode(nodeId)
      if (!node) return
      setContextMenu(null)
      setVolumeOpen(false)
      if (node.kind === 'folder') {
        handleOpenApp('computer', { folderId: node.id })
        return
      }
      recordRecentDoc(node.id)
      const targetApp = appIdForFsNode(node)
      if (targetApp) handleOpenApp(targetApp, { fileId: node.id })
    },
    [handleOpenApp, readNode],
  )

  useEffect(() => {
    if (powerState !== 'running') return
    const mark = () => notifyUserActivity()
    const opts: AddEventListenerOptions = { capture: true, passive: true }
    window.addEventListener('pointerdown', mark, opts)
    window.addEventListener('pointermove', mark, opts)
    window.addEventListener('keydown', mark, opts)
    window.addEventListener('wheel', mark, opts)
    window.addEventListener('touchstart', mark, opts)
    return () => {
      window.removeEventListener('pointerdown', mark, true)
      window.removeEventListener('pointermove', mark, true)
      window.removeEventListener('keydown', mark, true)
      window.removeEventListener('wheel', mark, true)
      window.removeEventListener('touchstart', mark, true)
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
      if (
        activeWindowId === null &&
        !startOpen &&
        !contextMenu &&
        !systemMenu &&
        !volumeOpen &&
        !event.altKey &&
        !event.metaKey
      ) {
        if (isNavDirection(event.key)) {
          event.preventDefault()
          type DesktopTarget = { kind: 'app'; id: AppId } | { kind: 'fs'; id: string }
          const items: SpatialItem<DesktopTarget>[] = [
            ...DESKTOP_APPS.map((app) => {
              const p = positions[app.id] ?? { x: 10, y: 10 }
              return {
                id: { kind: 'app', id: app.id } as DesktopTarget,
                cx: p.x + DESKTOP_ICON_WIDTH / 2,
                cy: p.y + DESKTOP_ICON_HEIGHT / 2,
              }
            }),
            ...desktopNodes.map((node) => {
              const p = fsIconPositions[node.id] ?? { x: 10, y: 10 }
              return {
                id: { kind: 'fs', id: node.id } as DesktopTarget,
                cx: p.x + DESKTOP_ICON_WIDTH / 2,
                cy: p.y + DESKTOP_ICON_HEIGHT / 2,
              }
            }),
          ]
          const next = findSpatialNeighbor(
            items,
            focusedDesktopTarget,
            event.key,
            (a, b) => a.kind === b.kind && a.id === b.id,
          )
          if (next) {
            setFocusedDesktopTarget(next)
            if (!event.ctrlKey) {
              if (next.kind === 'app') {
                clearFsSelection()
                selectSingle(next.id, false)
              } else {
                clearSelection()
                selectFsNode(next.id, false)
              }
            }
          }
          return
        }

        if (focusedDesktopTarget && event.key === ' ') {
          event.preventDefault()
          const additive = event.ctrlKey
          if (focusedDesktopTarget.kind === 'app') {
            if (!additive) clearFsSelection()
            selectSingle(focusedDesktopTarget.id, additive)
          } else {
            if (!additive) clearSelection()
            selectFsNode(focusedDesktopTarget.id, additive)
          }
          return
        }

        if (focusedDesktopTarget && !event.ctrlKey && event.key === 'Enter') {
          event.preventDefault()
          const openedApps = Array.from(selectedIds)
          const openedFs = Array.from(selectedNodeIds)
          if (openedApps.length > 0 || openedFs.length > 0) {
            for (const id of openedApps) handleOpenApp(id)
            for (const id of openedFs) handleOpenFsNode(id)
          } else if (focusedDesktopTarget.kind === 'app') {
            handleOpenApp(focusedDesktopTarget.id)
          } else {
            handleOpenFsNode(focusedDesktopTarget.id)
          }
          return
        }
      }

      if (
        activeWindowId === null &&
        !startOpen &&
        !contextMenu &&
        !systemMenu &&
        !volumeOpen &&
        (event.ctrlKey || event.metaKey) &&
        !event.altKey
      ) {
        const k = event.key.toLowerCase()
        if (k === 'x' && selectedNodeIds.size > 0) {
          event.preventDefault()
          setFsClipboard('cut', Array.from(selectedNodeIds))
          return
        }
        if (k === 'c' && selectedNodeIds.size > 0) {
          event.preventDefault()
          setFsClipboard('copy', Array.from(selectedNodeIds))
          return
        }
        if (k === 'v' && fsClipboard && fsClipboard.nodeIds.length > 0) {
          event.preventDefault()
          if (fsClipboard.mode === 'cut') {
            for (const id of fsClipboard.nodeIds) {
              const node = readNode(id)
              if (!node || node.parentId === FS_FOLDER_ID.DESKTOP) continue
              moveFsNode(id, FS_FOLDER_ID.DESKTOP)
            }
            clearFsClipboard()
          } else {
            for (const id of fsClipboard.nodeIds) {
              copyFsNode(id, FS_FOLDER_ID.DESKTOP, locale)
            }
          }
          return
        }
      }

      if (
        activeWindowId === null &&
        selectedNodeIds.size > 0 &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.metaKey
      ) {
        if (event.key === 'Delete') {
          for (const id of selectedNodeIds) {
            moveToTrash(id)
          }
          playSound('chimes')
          clearFsSelection()
          return
        }
        if (event.key === 'F2' && selectedNodeIds.size === 1 && selectedNodeId) {
          event.preventDefault()
          setRenameTargetId(selectedNodeId)
          return
        }
      }

      // Ctrl+Esc toggles Start Menu
      if (event.ctrlKey && !event.altKey && event.key === 'Escape') {
        event.preventDefault()
        setContextMenu(null)
        setSystemMenu(null)
        setVolumeOpen(false)
        toggleStart()
        return
      }

      // Alt+Space opens active window System Menu
      if (
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        (event.code === 'Space' || event.key === ' ')
      ) {
        if (activeWindowId && !switcher) {
          event.preventDefault()
          setContextMenu(null)
          setVolumeOpen(false)
          closeStartMenu()
          const targetWin = windows.find((w) => w.windowId === activeWindowId)
          if (targetWin && !targetWin.minimized) {
            const rect = getWindowTitlebarRect(targetWin)
            setSystemMenu({
              windowId: activeWindowId,
              x: rect.x,
              y: rect.y + rect.height,
              source: 'keyboard',
            })
          }
        }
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
          setSystemMenu(null)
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
        if (target) handleRestoreWindow(target.windowId, 'focus')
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
    closeStartMenu,
    closeWindow,
    getWindowTitlebarRect,
    handleRestoreWindow,
    orderedSwitcherItems,
    powerState,
    switcher,
    systemMenu,
    toggleStart,
    windows,
    clearFsSelection,
    clearSelection,
    contextMenu,
    desktopNodes,
    focusedDesktopTarget,
    fsClipboard,
    fsIconPositions,
    handleOpenApp,
    handleOpenFsNode,
    locale,
    copyFsNode,
    moveFsNode,
    moveToTrash,
    positions,
    readNode,
    renameNode,
    selectFsNode,
    selectSingle,
    selectedIds,
    selectedNodeId,
    selectedNodeIds,
    startOpen,
    t,
    volumeOpen,
  ])

  const getWorkspaceSize = useCallback(() => {
    const el = workspaceRef.current
    if (!el) return { width: window.innerWidth, height: window.innerHeight - 28 }
    return { width: el.clientWidth, height: el.clientHeight }
  }, [])

  const handleConfirmShutdown = useCallback(
    (action: ShutDownAction) => {
      setShutdownDialogOpen(false)
      setVolumeOpen(false)
      setContextMenu(null)
      setSystemMenu(null)
      setQlOverflowPos(null)
      setQuickResPos(null)
      setKeyboardWindowAction(null)
      setZoomAnimations([])
      pendingZoomCallbacksRef.current.clear()
      zoomingWindowIdsRef.current.clear()
      showDesktopSnapshotRef.current = null
      setSwitcher(null)
      setMarquee(null)
      pendingLaunchesRef.current.clear()
      clearSelection()
      clearFsSelection()
      setFocusedDesktopTarget(null)
      closeAllWindows()
      playSound('shutdown')
      if (action === 'restart') {
        setPowerState('booting')
      } else if (action === 'msdos') {
        setPowerState('msdos')
      } else {
        setPowerState('shutdown')
      }
    },
    [clearFsSelection, clearSelection, closeAllWindows],
  )

  const handleBootComplete = useCallback(() => {
    resetSessionWindows()
    setPowerState('running')
    playSound('startup')
  }, [resetSessionWindows])

  const handleWorkspacePointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) return
      const wasActive =
        activeWindowId === null && !startOpen && !contextMenu && !systemMenu && !volumeOpen
      blurWindows()
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }
      setContextMenu(null)
      setSystemMenu(null)
      setVolumeOpen(false)
      closeStartMenu()
      if (event.button !== 0) return

      if (wasActive) {
        clearSelection()
        clearFsSelection()
      }
      const rect = event.currentTarget.getBoundingClientRect()
      const startX = event.clientX - rect.left
      const startY = event.clientY - rect.top
      marqueeOriginRef.current = { x: startX, y: startY }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    [
      activeWindowId,
      blurWindows,
      clearFsSelection,
      clearSelection,
      closeStartMenu,
      contextMenu,
      startOpen,
      systemMenu,
      volumeOpen,
    ],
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
      selectFsByRect(nextRect)
    },
    [selectByRect, selectFsByRect],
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
      blurWindows()
      if (document.activeElement instanceof HTMLElement && document.activeElement.closest('.w95-window')) {
        document.activeElement.blur()
      }
      setContextMenu(null)
      setVolumeOpen(false)
      closeStartMenu()
      if (event.button !== 0) return
      setFocusedDesktopTarget({ kind: 'fs', id: nodeId })

      const additive = event.ctrlKey || event.metaKey
      if (additive) {
        selectFsNode(nodeId, true)
        return
      }

      const alreadySelected = selectedNodeIds.has(nodeId)
      if (!alreadySelected) {
        clearSelection()
        selectFsNode(nodeId, false)
      }

      const dragIds = alreadySelected ? Array.from(selectedNodeIds) : [nodeId]
      const origins: Record<string, Point> = {}
      for (const id of dragIds) {
        origins[id] = fsIconPositions[id] ?? { x: 10, y: 10 }
      }
      fsDragRef.current = {
        nodeId,
        nodeIds: dragIds,
        startX: event.clientX,
        startY: event.clientY,
        origins,
        moved: false,
      }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    [blurWindows, clearSelection, closeStartMenu, fsIconPositions, selectFsNode, selectedNodeIds],
  )

  const findFsDropTarget = useCallback(
    (clientX: number, clientY: number, dragId: string): string | null => {
      const visible = readFsPointerDrop(clientX, clientY, dragId)
      if (visible.kind === 'recycle') return 'recycle'
      if (visible.kind === 'self') return 'self'
      if (visible.kind === 'folder') return `folder:${visible.id}`
      if (visible.kind === 'blocked') return null

      const el = workspaceRef.current
      if (!el) return null
      const rect = el.getBoundingClientRect()
      const x = clientX - rect.left
      const y = clientY - rect.top
      const hit = (pos: Point) =>
        x >= pos.x &&
        x < pos.x + DESKTOP_ICON_WIDTH &&
        y >= pos.y &&
        y < pos.y + DESKTOP_ICON_HEIGHT

      const recycle = positions.recycle
      if (recycle && hit(recycle)) return 'recycle'

      for (const node of desktopNodes) {
        if (node.id === dragId || node.kind !== 'folder') continue
        const pos = fsIconPositions[node.id]
        if (pos && hit(pos)) return `folder:${node.id}`
      }
      return null
    },
    [desktopNodes, fsIconPositions, positions],
  )

  const handleFsIconPointerMove = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      const drag = fsDragRef.current
      if (!drag) return
      const dx = event.clientX - drag.startX
      const dy = event.clientY - drag.startY
      if (!drag.moved && Math.hypot(dx, dy) < 4) return
      drag.moved = true
      const board = workspaceRef.current?.getBoundingClientRect()
      if (board) {
        setDragGhosts(
          drag.nodeIds.flatMap((id) => {
            const node = desktopNodes.find((item) => item.id === id)
            const origin = drag.origins[id]
            if (!node || !origin) return []
            return [
              {
                key: id,
                iconSrc: iconSrcForFsNode(node),
                name: node.name,
                x: board.left + origin.x + dx,
                y: board.top + origin.y + dy,
              },
            ]
          }),
        )
      }
      const nextHover = findFsDropTarget(event.clientX, event.clientY, drag.nodeId)
      setDropHover((prev) => (prev === nextHover ? prev : nextHover))
      const visible = readFsPointerDrop(event.clientX, event.clientY, drag.nodeId)
      paintFsDropHighlight(
        event.clientX,
        event.clientY,
        visible.kind === 'folder'
          ? visible
          : nextHover?.startsWith('folder:')
            ? { kind: 'folder', id: nextHover.slice('folder:'.length) }
            : { kind: 'none' },
      )
    },
    [desktopNodes, findFsDropTarget],
  )

  const handleFsIconPointerUp = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      const drag = fsDragRef.current
      fsDragRef.current = null
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      const hover = drag?.moved
        ? findFsDropTarget(event.clientX, event.clientY, drag.nodeId)
        : null
      setDropHover(null)
      clearFsDropHighlight()
      setDragGhosts([])
      if (!drag?.moved) {
        if (drag && !(event.ctrlKey || event.metaKey)) {
          clearSelection()
          selectFsNode(drag.nodeId, false)
        }
        return
      }
      if (hover === 'recycle') {
        for (const id of drag.nodeIds) {
          moveToTrash(id)
        }
        playSound('chimes')
        clearFsSelection()
        return
      }
      if (hover === 'self') {
        const name = readNode(drag.nodeId)?.name
        if (name) setMoveErrorName(name)
        return
      }
      if (hover?.startsWith('folder:')) {
        const parentId = hover.slice('folder:'.length)
        let movedAny = false
        for (const id of drag.nodeIds) {
          const node = readNode(id)
          if (!node) continue
          if (node.id === parentId || node.parentId === parentId) {
            if (drag.nodeIds.length === 1) {
              setMoveErrorName(node.name)
              return
            }
            continue
          }
          if (moveFsNode(id, parentId)) movedAny = true
        }
        if (movedAny) {
          clearFsSelection()
          return
        }
      }
      const { width, height } = getWorkspaceSize()
      const dx = event.clientX - drag.startX
      const dy = event.clientY - drag.startY
      const nextPositions: Record<string, Point> = {}
      for (const id of drag.nodeIds) {
        const origin = drag.origins[id]
        if (!origin) continue
        nextPositions[id] = clampDesktopPoint(
          { x: origin.x + dx, y: origin.y + dy },
          width,
          height,
        )
      }
      placeFsNodes(nextPositions, true)
    },
    [
      clearFsSelection,
      clearSelection,
      findFsDropTarget,
      getWorkspaceSize,
      moveFsNode,
      moveToTrash,
      placeFsNodes,
      readNode,
      selectFsNode,
    ],
  )

  const handleFsIconContextMenu = useCallback(
    (nodeId: string, event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault()
      event.stopPropagation()
      blurWindows()
      setVolumeOpen(false)
      closeStartMenu()
      setFocusedDesktopTarget({ kind: 'fs', id: nodeId })
      if (!selectedNodeIds.has(nodeId)) {
        clearSelection()
        selectFsNode(nodeId, false)
      }
      setContextMenu({ kind: 'fs', nodeId, x: event.clientX, y: event.clientY })
    },
    [blurWindows, clearSelection, closeStartMenu, selectFsNode, selectedNodeIds],
  )

  const handleIconPointerDown = useCallback(
    (appId: AppId, event: PointerEvent<HTMLButtonElement>) => {
      event.stopPropagation()
      blurWindows()
      if (document.activeElement instanceof HTMLElement && document.activeElement.closest('.w95-window')) {
        document.activeElement.blur()
      }
      setContextMenu(null)
      setVolumeOpen(false)
      closeStartMenu()
      if (event.button !== 0) return
      setFocusedDesktopTarget({ kind: 'app', id: appId })

      const additive = event.ctrlKey || event.metaKey
      if (additive) {
        selectSingle(appId, true)
        return
      }

      clearFsSelection()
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
    [blurWindows, clearFsSelection, closeStartMenu, positions, selectSingle, selectedIds],
  )

  const handleIconPointerMove = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      const drag = iconDragRef.current
      if (!drag) return
      const dx = event.clientX - drag.startX
      const dy = event.clientY - drag.startY
      if (!drag.moved && Math.hypot(dx, dy) < 4) return

      drag.moved = true
      const board = workspaceRef.current?.getBoundingClientRect()
      if (board) {
        setDragGhosts(
          Object.entries(drag.origins).flatMap(([id, origin]) => {
            const app = APPS_BY_ID[id as AppId]
            if (!app) return []
            return [
              {
                key: id,
                iconSrc: app.iconSrc,
                name: t(app.desktopLabelKey ?? app.titleKey),
                x: board.left + origin.x + dx,
                y: board.top + origin.y + dy,
              },
            ]
          }),
        )
      }
    },
    [t],
  )

  const handleIconPointerUp = useCallback(
    (appId: AppId, event: PointerEvent<HTMLButtonElement>) => {
      const drag = iconDragRef.current
      iconDragRef.current = null
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      if (!drag) return
      setDragGhosts([])
      if (drag.moved) {
        const { width, height } = getWorkspaceSize()
        moveIcons(drag.origins, event.clientX - drag.startX, event.clientY - drag.startY, width, height)
        finishDrag(height)
      } else if (!(event.ctrlKey || event.metaKey)) {
        selectSingle(appId, false)
      }
    },
    [finishDrag, getWorkspaceSize, moveIcons, selectSingle],
  )

  const handleIconContextMenu = useCallback(
    (appId: AppId, event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault()
      event.stopPropagation()
      blurWindows()
      setVolumeOpen(false)
      closeStartMenu()
      setFocusedDesktopTarget({ kind: 'app', id: appId })
      if (!selectedIds.has(appId)) {
        selectSingle(appId, false)
      }
      setContextMenu({ kind: 'icon', appId, x: event.clientX, y: event.clientY })
    },
    [blurWindows, closeStartMenu, selectSingle, selectedIds],
  )

  if (powerState === 'booting') {
    return <BootScreen onComplete={handleBootComplete} />
  }

  if (powerState === 'shutdown' || powerState === 'msdos') {
    return <PowerScreen mode={powerState} onPowerOn={() => setPowerState('booting')} />
  }

  const clock = formatLocalizedTime(now, locale)
  const desktopHasFocus =
    activeWindowId === null &&
    !startOpen &&
    !contextMenu &&
    !systemMenu &&
    !qlOverflowPos &&
    !volumeOpen
  const systemMenuWin = systemMenu
    ? windows.find((w) => w.windowId === systemMenu.windowId) ?? null
    : null
  const systemMenuApp = systemMenuWin ? APPS_BY_ID[systemMenuWin.appId] : null

  const getQuickLaunchLabel = (id: QuickLaunchItemId) => {
    if (id === 'ie') return t('quickLaunch.ie')
    if (id === 'show-desktop') return t('quickLaunch.showDesktop')
    return t('quickLaunch.computer')
  }

  const runQuickLaunchItem = (id: QuickLaunchItemId) => {
    if (id === 'ie') handleOpenApp('internet-explorer')
    else if (id === 'show-desktop') handleShowDesktop()
    else handleOpenApp('computer')
  }

  const quickLaunchSide = qlLayout.side
  const quickLaunchStacked = taskbarRows >= 2 && (qlLayout.dock === 'bottom' || qlLayout.dock === 'top')
  const quickLaunchDockedBottom = taskbarRows >= 2 && qlLayout.dock === 'bottom'
  const quickLaunchDockedTop = taskbarRows >= 2 && qlLayout.dock === 'top'
  const maxInlineQlWidth = Math.max(
    QL_DEFAULT_WIDTH,
    workspaceSize.width - 210,
  )
  const quickLaunchWidth = Math.min(qlLayout.width, maxInlineQlWidth)
  const qlHasOverflow = !quickLaunchStacked && quickLaunchWidth < QL_DEFAULT_WIDTH
  const qlVisibleCount = qlHasOverflow
    ? Math.max(0, Math.min(QL_ITEM_IDS.length, Math.floor((quickLaunchWidth - 16) / QL_ITEM_SLOT)))
    : QL_ITEM_IDS.length
  const qlVisibleIds = QL_ITEM_IDS.slice(0, qlVisibleCount)
  const qlHiddenIds = QL_ITEM_IDS.slice(qlVisibleCount)

  const startBandDrag = (
    handle: 'first' | 'middle' | 'stacked-top' | 'stacked-bottom',
    e: PointerEvent<HTMLDivElement>,
  ) => {
    if (e.button !== 0) return
    e.preventDefault()
    qlDragCleanupRef.current?.()
    setQlOverflowPos(null)

    const currentRows = taskbarRows
    const drag = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      originWidth: quickLaunchWidth,
      originSide: qlLayout.side,
      originDock: qlLayout.dock,
      layout: { ...qlLayout, width: quickLaunchWidth },
      swapped: false,
    }
    qlResizeRef.current = drag

    const finishDrag = () => {
      qlDragCleanupRef.current?.()
      const current = qlResizeRef.current
      qlResizeRef.current = null
      if (current) {
        saveQuickLaunchLayout(current.layout)
      }
    }

    const onMove = (moveEvent: globalThis.PointerEvent) => {
      const current = qlResizeRef.current
      if (!current) {
        finishDrag()
        return
      }
      if ((moveEvent.buttons & 1) === 0) {
        finishDrag()
        return
      }

      const dx = moveEvent.clientX - current.startX
      const dy = moveEvent.clientY - current.startY
      const rebarRect = rebarRef.current?.getBoundingClientRect()
      const rebarW = rebarRect?.width ?? Math.max(240, window.innerWidth - 180)
      const maxWidth = Math.max(QL_DEFAULT_WIDTH, Math.round(rebarW - 36))

      if (current.handle === 'stacked-top' || current.handle === 'stacked-bottom') {
        const movingQl =
          (current.handle === 'stacked-top' && current.originDock === 'top') ||
          (current.handle === 'stacked-bottom' && current.originDock === 'bottom')

        if (Math.abs(dy) > 20 && Math.abs(dy) >= Math.abs(dx)) {
          const nextDock: QuickLaunchDock =
            current.handle === 'stacked-bottom'
              ? dy < -20
                ? movingQl
                  ? 'top'
                  : 'bottom'
                : current.originDock
              : dy > 20
                ? movingQl
                  ? 'bottom'
                  : 'top'
                : current.originDock
          if (nextDock !== current.layout.dock) {
            const next: QuickLaunchLayout = { ...current.layout, dock: nextDock }
            current.layout = next
            current.swapped = true
            setQlLayout(next)
          }
          return
        }

        if (dx > 28 && rebarRect) {
          const relX = Math.max(
            QL_MIN_WIDTH,
            Math.min(maxWidth, Math.round(moveEvent.clientX - rebarRect.left)),
          )
          const next: QuickLaunchLayout = movingQl
            ? {
                width: Math.max(QL_MIN_WIDTH, Math.round(rebarW - relX)),
                side: 'right',
                dock: 'inline',
              }
            : { width: relX, side: 'left', dock: 'inline' }
          current.layout = next
          current.swapped = true
          setQlLayout(next)
        }
        return
      }

      if (currentRows >= 2 && Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx) * 1.15) {
        const draggingQl =
          (current.handle === 'first' && current.originSide === 'left') ||
          (current.handle === 'middle' && current.originSide === 'right')
        const nextDock: QuickLaunchDock = draggingQl
          ? dy > 0
            ? 'bottom'
            : 'top'
          : dy > 0
            ? 'top'
            : 'bottom'
        if (current.layout.dock !== nextDock) {
          const next: QuickLaunchLayout = {
            ...current.layout,
            width: QL_DEFAULT_WIDTH,
            dock: nextDock,
          }
          current.layout = next
          current.swapped = true
          setQlLayout(next)
        }
        return
      }

      if (current.handle === 'first') {
        if (current.originSide === 'left') {
          const shouldSwap = dx > current.originWidth + 14
          const nextSide: QuickLaunchSide = shouldSwap ? 'right' : 'left'
          if (current.layout.side !== nextSide || current.layout.dock !== 'inline') {
            const next: QuickLaunchLayout = {
              width: shouldSwap ? QL_DEFAULT_WIDTH : current.originWidth,
              side: nextSide,
              dock: 'inline',
            }
            current.layout = next
            current.swapped = shouldSwap
            setQlLayout(next)
          }
        } else {
          const shouldSwap = dx > 48
          const nextSide: QuickLaunchSide = shouldSwap ? 'left' : 'right'
          if (current.layout.side !== nextSide || current.layout.dock !== 'inline') {
            const next: QuickLaunchLayout = {
              width: shouldSwap ? QL_DEFAULT_WIDTH : current.originWidth,
              side: nextSide,
              dock: 'inline',
            }
            current.layout = next
            current.swapped = shouldSwap
            setQlLayout(next)
          }
        }
        return
      }

      if (current.originSide === 'left') {
        const raw = current.originWidth + dx
        if (raw < QL_MIN_WIDTH - 14) {
          if (current.layout.side !== 'right' || current.layout.dock !== 'inline') {
            const next: QuickLaunchLayout = {
              width: QL_DEFAULT_WIDTH,
              side: 'right',
              dock: 'inline',
            }
            current.layout = next
            current.swapped = true
            setQlLayout(next)
          }
          return
        }
        const nextWidth = Math.round(Math.max(QL_MIN_WIDTH, Math.min(maxWidth, raw)))
        const next: QuickLaunchLayout = { width: nextWidth, side: 'left', dock: 'inline' }
        current.layout = next
        current.swapped = false
        setQlLayout(next)
      } else {
        const raw = current.originWidth - dx
        if (raw < QL_MIN_WIDTH - 14) {
          if (current.layout.side !== 'left' || current.layout.dock !== 'inline') {
            const next: QuickLaunchLayout = {
              width: QL_DEFAULT_WIDTH,
              side: 'left',
              dock: 'inline',
            }
            current.layout = next
            current.swapped = true
            setQlLayout(next)
          }
          return
        }
        const nextWidth = Math.round(Math.max(QL_MIN_WIDTH, Math.min(maxWidth, raw)))
        const next: QuickLaunchLayout = { width: nextWidth, side: 'right', dock: 'inline' }
        current.layout = next
        current.swapped = false
        setQlLayout(next)
      }
    }

    window.addEventListener('pointermove', onMove, true)
    window.addEventListener('pointerup', finishDrag, true)
    window.addEventListener('pointercancel', finishDrag, true)
    window.addEventListener('blur', finishDrag)

    qlDragCleanupRef.current = () => {
      window.removeEventListener('pointermove', onMove, true)
      window.removeEventListener('pointerup', finishDrag, true)
      window.removeEventListener('pointercancel', finishDrag, true)
      window.removeEventListener('blur', finishDrag)
      qlDragCleanupRef.current = null
    }
  }

  const handleMiddleBandDoubleClick = () => {
    setQlOverflowPos(null)
    const nextWidth = qlLayout.width < QL_DEFAULT_WIDTH ? QL_DEFAULT_WIDTH : QL_MIN_WIDTH
    const next: QuickLaunchLayout = { ...qlLayout, width: nextWidth }
    setQlLayout(next)
    saveQuickLaunchLayout(next)
  }

  const quickLaunchBandEl = (
    <div
      className={`w95-quicklaunch${quickLaunchStacked ? ' w95-quicklaunch--stacked' : ''}`}
      style={quickLaunchStacked ? undefined : { width: quickLaunchWidth }}
      role="toolbar"
      aria-label="Quick Launch"
    >
      <div className="w95-quicklaunch__items">
        {qlVisibleIds.map((id) => {
          const label = getQuickLaunchLabel(id)
          return (
            <button
              key={id}
              type="button"
              className="w95-ql-btn"
              title={label}
              aria-label={label}
              onClick={() => runQuickLaunchItem(id)}
            >
              {renderQuickLaunchIcon(id)}
            </button>
          )
        })}
      </div>
      {qlHiddenIds.length > 0 ? (
        <button
          type="button"
          className={`w95-ql-chevron${qlOverflowPos ? ' w95-ql-chevron--open' : ''}`}
          aria-label="More Quick Launch items"
          aria-haspopup="menu"
          aria-expanded={Boolean(qlOverflowPos)}
          onClick={(e) => {
            setContextMenu(null)
            setSystemMenu(null)
            setVolumeOpen(false)
            closeStartMenu()
            if (qlOverflowPos) {
              setQlOverflowPos(null)
              return
            }
            const rect = e.currentTarget.getBoundingClientRect()
            setQlOverflowPos({
              left: Math.round(rect.left),
              top: Math.round(rect.top),
            })
          }}
        >
          <ChevronDoubleRightIcon />
        </button>
      ) : null}
    </div>
  )

  const taskbarWindowsBandEl = (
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
            data-taskbtn-id={win.windowId}
            className={`w95-taskbtn w95-bevel-out${active ? ' w95-taskbtn--active' : ''}`}
            onClick={() => {
              setContextMenu(null)
              setSystemMenu(null)
              setVolumeOpen(false)
              if (win.minimized) handleRestoreWindow(win.windowId, 'focus')
              else if (!active) focusWindow(win.windowId)
              else handleMinimizeWindow(win.windowId)
            }}
            onContextMenu={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setContextMenu(null)
              setVolumeOpen(false)
              closeStartMenu()
              setSystemMenu({
                windowId: win.windowId,
                x: e.clientX,
                y: e.clientY,
                source: 'taskbar',
              })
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
  )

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
        <div className={`w95-desktop-icons${desktopHasFocus ? '' : ' w95-desktop-icons--inactive'}`}>
          {DESKTOP_APPS.map((app) => {
            const pos = positions[app.id] ?? { x: 10, y: 10 }
            const iconSrc = app.iconSrc
            const isFocused =
              desktopHasFocus &&
              focusedDesktopTarget?.kind === 'app' &&
              focusedDesktopTarget.id === app.id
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
                focused={isFocused}
                dropTarget={app.id === 'recycle' && dropHover === 'recycle'}
                dropKind={app.id === 'recycle' ? 'recycle' : undefined}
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
            const isFocused =
              desktopHasFocus &&
              focusedDesktopTarget?.kind === 'fs' &&
              focusedDesktopTarget.id === node.id
            return (
              <DesktopIcon
                key={node.id}
                label={node.name}
                iconSrc={iconSrcForFsNode(node)}
                x={pos.x}
                y={pos.y}
                selected={selectedNodeIds.has(node.id)}
                focused={isFocused}
                cut={isNodeCut(fsClipboard, node.id)}
                dropTarget={dropHover === `folder:${node.id}`}
                dropKind={node.kind === 'folder' ? 'folder' : undefined}
                fsId={node.kind === 'folder' ? node.id : undefined}
                onPointerDown={(e) => handleFsIconPointerDown(node.id, e)}
                onPointerMove={handleFsIconPointerMove}
                onPointerUp={handleFsIconPointerUp}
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
              windowId={win.windowId}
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
              keyboardAction={
                keyboardWindowAction?.windowId === win.windowId ? keyboardWindowAction : null
              }
              onFocus={() => {
                setContextMenu(null)
                setVolumeOpen(false)
                focusWindow(win.windowId)
              }}
              onClose={() => {
                setSystemMenu((prev) => (prev?.windowId === win.windowId ? null : prev))
                closeWindow(win.windowId)
              }}
              onMinimize={() => handleMinimizeWindow(win.windowId)}
              onToggleMaximize={() => handleToggleMaximize(win.windowId)}
              onMove={(x, y) => moveWindow(win.windowId, x, y)}
              onResize={(x, y, w, h) => setWindowRect(win.windowId, x, y, w, h)}
              onOpenSystemMenu={(pos) => {
                setContextMenu(null)
                setVolumeOpen(false)
                closeStartMenu()
                setSystemMenu((prev) =>
                  pos.source === 'icon' &&
                  prev?.windowId === win.windowId &&
                  prev.source === 'icon'
                    ? null
                    : { windowId: win.windowId, x: pos.x, y: pos.y, source: pos.source },
                )
              }}
              onCloseSystemMenu={() => setSystemMenu(null)}
              onKeyboardActionDone={() =>
                setKeyboardWindowAction((prev) =>
                  prev?.windowId === win.windowId ? null : prev,
                )
              }
            >
              <WindowAppSlot
                win={win}
                AppWindow={AppWindow}
                closeWindow={closeWindow}
                openApp={handleOpenApp}
                openFsNode={handleOpenFsNode}
                setWindowTitle={setWindowTitle}
                resizeWindow={resizeWindow}
              />
            </Win95Window>
          )
        })}
      </div>

      <DesktopContextMenu
        menu={contextMenu}
        autoArrange={autoArrange}
        canPaste={Boolean(fsClipboard && fsClipboard.nodeIds.length > 0)}
        onClose={() => setContextMenu(null)}
        onPaste={() => {
          if (!fsClipboard || fsClipboard.nodeIds.length === 0) return
          if (fsClipboard.mode === 'cut') {
            for (const id of fsClipboard.nodeIds) {
              const node = readNode(id)
              if (!node || node.parentId === FS_FOLDER_ID.DESKTOP) continue
              moveFsNode(id, FS_FOLDER_ID.DESKTOP)
            }
            clearFsClipboard()
          } else {
            for (const id of fsClipboard.nodeIds) {
              copyFsNode(id, FS_FOLDER_ID.DESKTOP, locale)
            }
          }
        }}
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
        onFsCut={(nodeId) => {
          const targets = selectedNodeIds.has(nodeId) ? Array.from(selectedNodeIds) : [nodeId]
          setFsClipboard('cut', targets)
        }}
        onFsCopy={(nodeId) => {
          const targets = selectedNodeIds.has(nodeId) ? Array.from(selectedNodeIds) : [nodeId]
          setFsClipboard('copy', targets)
        }}
        onFsDelete={(nodeId) => {
          const targets = selectedNodeIds.has(nodeId) ? Array.from(selectedNodeIds) : [nodeId]
          for (const id of targets) moveToTrash(id)
          playSound('chimes')
          clearFsSelection()
        }}
        onFsRename={(nodeId) => {
          setRenameTargetId(nodeId)
        }}
      />

      <footer
        className={`w95-taskbar${
          taskbarRows > 1 ? ' w95-taskbar--multi-row' : ''
        }${
          taskbarSettings.autoHide && !startOpen && !volumeOpen && !systemMenu && !qlOverflowPos
            ? ' w95-taskbar--autohide'
            : ''
        }${!taskbarSettings.alwaysOnTop ? ' w95-taskbar--behind' : ''}`}
        style={{ height: taskbarHeight }}
        onMouseDown={(event) => {
          setContextMenu(null)
          const target = event.target as HTMLElement | null
          if (!target?.closest('.w95-taskbtn, .w95-start, .w95-ql-btn, .w95-ql-chevron, .w95-taskbar__band-handle--resizable, .w95-taskbar__resize-edge')) {
            setSystemMenu(null)
            blurWindows()
          }
        }}
        onContextMenu={(e) => {
          e.preventDefault()
          const target = e.target as HTMLElement | null
          if (target?.closest('.w95-taskbtn, .w95-start, .w95-ql-btn, .w95-ql-chevron, .w95-taskbar__band-handle--resizable, .w95-taskbar__resize-edge')) return
          handleOpenApp('taskbar-properties')
        }}
      >
        <div
          className="w95-taskbar__resize-edge"
          role="separator"
          aria-orientation="horizontal"
          aria-label="Resize Taskbar"
          onPointerDown={(e) => {
            if (e.button !== 0) return
            e.preventDefault()
            e.stopPropagation()
            setContextMenu(null)
            setSystemMenu(null)
            setQlOverflowPos(null)
            setQuickResPos(null)
            setVolumeOpen(false)
            closeStartMenu()
            taskbarResizeRef.current = {
              originRows: taskbarRows,
              nextRows: taskbarRows,
              moved: false,
            }
            setTaskbarOutlineHeight(taskbarHeight)
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            const drag = taskbarResizeRef.current
            if (!drag) return
            const desiredHeight = window.innerHeight - e.clientY
            const rawRows = Math.round((desiredHeight - TASKBAR_BASE_HEIGHT) / TASKBAR_ROW_STEP) + 1
            const nextRows = Math.max(1, Math.min(getMaxTaskbarRows(), rawRows))
            if (nextRows !== drag.nextRows) {
              drag.moved = true
              drag.nextRows = nextRows
              setTaskbarOutlineHeight(taskbarHeightForRows(nextRows))
            }
          }}
          onPointerUp={(e) => {
            const drag = taskbarResizeRef.current
            taskbarResizeRef.current = null
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId)
            }
            setTaskbarOutlineHeight(null)
            if (drag && drag.nextRows !== drag.originRows) {
              setTaskbarRows(drag.nextRows)
              try {
                window.localStorage.setItem(TASKBAR_ROWS_STORAGE_KEY, String(drag.nextRows))
              } catch {
                // ignore
              }
            }
          }}
          onPointerCancel={(e) => {
            taskbarResizeRef.current = null
            setTaskbarOutlineHeight(null)
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId)
            }
          }}
        />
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
            smallIcons={taskbarSettings.smallStartIcons}
            onOpenApp={handleOpenApp}
            onOpenFsNode={(nodeId) => {
              closeStartMenu()
              handleOpenFsNode(nodeId)
            }}
            onShutDown={() => {
              clearSelection()
              closeStartMenu()
              setContextMenu(null)
              setVolumeOpen(false)
              setShutdownDialogOpen(true)
            }}
          />
        </div>

        <span className="w95-taskbar__vsep" aria-hidden="true" />

        <div
          ref={rebarRef}
          className={`w95-taskbar__rebar${quickLaunchStacked ? ' w95-taskbar__rebar--stacked' : ''}`}
        >
          {quickLaunchStacked ? (
            <>
              <div className="w95-taskbar__rebar-row w95-taskbar__rebar-row--grow">
                <div
                  className="w95-taskbar__band-handle w95-taskbar__band-handle--resizable"
                  role="separator"
                  aria-orientation="vertical"
                  aria-label="Move Top Band"
                  onPointerDown={(e) => startBandDrag('stacked-top', e)}
                >
                  <span className="w95-taskbar__gripper" />
                </div>
                {quickLaunchDockedTop ? quickLaunchBandEl : taskbarWindowsBandEl}
              </div>
              <div className="w95-taskbar__hsep" aria-hidden="true" />
              <div className="w95-taskbar__rebar-row w95-taskbar__rebar-row--grow">
                <div
                  className="w95-taskbar__band-handle w95-taskbar__band-handle--resizable"
                  role="separator"
                  aria-orientation="vertical"
                  aria-label="Move Bottom Band"
                  onPointerDown={(e) => startBandDrag('stacked-bottom', e)}
                >
                  <span className="w95-taskbar__gripper" />
                </div>
                {quickLaunchDockedBottom ? quickLaunchBandEl : taskbarWindowsBandEl}
              </div>
            </>
          ) : (
            <div className="w95-taskbar__rebar-row w95-taskbar__rebar-row--grow">
              <div
                className="w95-taskbar__band-handle w95-taskbar__band-handle--resizable"
                role="separator"
                aria-orientation="vertical"
                aria-label="Move Taskbar Band"
                onPointerDown={(e) => startBandDrag('first', e)}
              >
                <span className="w95-taskbar__gripper" />
              </div>

              {quickLaunchSide === 'left' ? quickLaunchBandEl : taskbarWindowsBandEl}

              <div
                className="w95-taskbar__band-handle w95-taskbar__band-handle--resizable"
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize Quick Launch"
                onPointerDown={(e) => startBandDrag('middle', e)}
                onDoubleClick={handleMiddleBandDoubleClick}
              >
                <span className="w95-taskbar__divider" />
                <span className="w95-taskbar__gripper" />
              </div>

              {quickLaunchSide === 'left' ? taskbarWindowsBandEl : quickLaunchBandEl}
            </div>
          )}
        </div>

        <span className="w95-taskbar__vsep w95-taskbar__vsep--tray" aria-hidden="true" />

        <div className="w95-system-tray w95-tray">
          <div className="w95-system-tray__icons">
            {displaySettings.showTrayIcon ? (
              <button
                type="button"
                className="w95-tray-btn w95-tray-display-btn"
                aria-label={t('app.display.title')}
                title={t('app.display.title')}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  closeStartMenu()
                  setVolumeOpen(false)
                  setQlOverflowPos(null)
                  if (quickResPos) {
                    setQuickResPos(null)
                    return
                  }
                  const rect = e.currentTarget.getBoundingClientRect()
                  setQuickResPos({ left: Math.round(rect.left), top: Math.round(rect.top) })
                }}
                onDoubleClick={() => {
                  setQuickResPos(null)
                  handleOpenApp('display-properties')
                }}
              >
                <img
                  className="w95-system-tray__icon"
                  src="/icons/computer-display-small.png"
                  alt=""
                  width={16}
                  height={16}
                  draggable={false}
                />
              </button>
            ) : null}
            <button
              type="button"
              className="w95-tray-btn"
              aria-label={t('tray.volume')}
              title={t('tray.volume')}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => {
                closeStartMenu()
                setQuickResPos(null)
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
          </div>
          {taskbarSettings.showClock ? (
            <button
              type="button"
              className="w95-clock-btn"
              title={t('app.dateTime.title')}
              onDoubleClick={() => handleOpenApp('date-time')}
            >
              <span className="w95-clock">{clock}</span>
            </button>
          ) : null}

          <VolumePopover open={volumeOpen} onClose={() => setVolumeOpen(false)} />
        </div>
      </footer>

      {moveErrorName ? (
        <FsMoveErrorAlert name={moveErrorName} onClose={() => setMoveErrorName(null)} />
      ) : null}

      {renameTargetId
        ? (() => {
            const target = readNode(renameTargetId)
            if (!target) return null
            return (
              <Win95RenameDialog
                initialName={target.name}
                isFolder={target.kind === 'folder'}
                iconSrc={iconSrcForFsNode(target)}
                onSubmit={(nextName) => {
                  renameNode(target.id, nextName)
                  setRenameTargetId(null)
                }}
                onCancel={() => setRenameTargetId(null)}
              />
            )
          })()
        : null}

      <ShutdownDialog
        open={shutdownDialogOpen}
        onConfirm={handleConfirmShutdown}
        onCancel={() => setShutdownDialogOpen(false)}
        onHelp={() => {
          setShutdownDialogOpen(false)
          handleOpenApp('help')
        }}
      />

      {taskbarOutlineHeight !== null
        ? createPortal(
            <div
              className="w95-window-drag-outline"
              style={{
                left: 0,
                bottom: 0,
                width: '100vw',
                height: taskbarOutlineHeight,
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

      {qlOverflowPos && qlHiddenIds.length > 0
        ? createPortal(
            <ul
              ref={qlOverflowRef}
              className="w95-ctx w95-ql-overflow w95-window-frame"
              style={{
                left: Math.max(4, Math.min(qlOverflowPos.left, window.innerWidth - 200)),
                bottom: Math.max(28, window.innerHeight - qlOverflowPos.top + 2),
              }}
              role="menu"
              onMouseDown={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
            >
              {qlHiddenIds.map((id) => (
                <li key={id} className="w95-ctx__entry" role="none">
                  <button
                    type="button"
                    role="menuitem"
                    className="w95-ctx__item"
                    onClick={() => {
                      setQlOverflowPos(null)
                      runQuickLaunchItem(id)
                    }}
                  >
                    <span className="w95-ql-overflow__icon">{renderQuickLaunchIcon(id)}</span>
                    <span className="w95-ctx__label">{getQuickLaunchLabel(id)}</span>
                  </button>
                </li>
              ))}
            </ul>,
            document.body,
          )
        : null}

      {quickResPos
        ? createPortal(
            <ul
              ref={quickResRef}
              className="w95-ctx w95-ql-overflow w95-window-frame"
              style={{
                right: 6,
                bottom: Math.max(28, window.innerHeight - quickResPos.top + 2),
              }}
              role="menu"
              onMouseDown={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
            >
              {DESKTOP_AREA_PRESETS.map((preset) => {
                const isCurrent =
                  displaySettings.desktopWidth === preset.w &&
                  displaySettings.desktopHeight === preset.h
                return (
                  <li key={`${preset.w}x${preset.h}`} className="w95-ctx__entry" role="none">
                    <button
                      type="button"
                      role="menuitem"
                      className="w95-ctx__item"
                      onClick={() => {
                        setQuickResPos(null)
                        commitDisplaySettings({
                          ...displaySettings,
                          desktopWidth: preset.w,
                          desktopHeight: preset.h,
                        })
                      }}
                    >
                      <span className="w95-ctx__check">{isCurrent ? '•' : ''}</span>
                      <span className="w95-ctx__label">
                        {preset.w} × {preset.h}
                      </span>
                    </button>
                  </li>
                )
              })}
              <li className="w95-ctx__divider" aria-hidden="true" />
              <li className="w95-ctx__entry" role="none">
                <button
                  type="button"
                  role="menuitem"
                  className="w95-ctx__item w95-ctx__item--default"
                  onClick={() => {
                    setQuickResPos(null)
                    handleOpenApp('display-properties')
                  }}
                >
                  <span className="w95-ctx__check" />
                  <span className="w95-ctx__label">{t('display.trayAdjust')}</span>
                </button>
              </li>
            </ul>,
            document.body,
          )
        : null}

      <WindowSystemMenu
        menu={systemMenuWin ? systemMenu : null}
        minimized={systemMenuWin?.minimized ?? false}
        maximized={systemMenuWin?.maximized ?? false}
        resizable={Boolean(systemMenuApp?.resizable)}
        hideMinMax={Boolean(systemMenuApp?.hideMinMax)}
        onCloseMenu={() => setSystemMenu(null)}
        onRestore={() => {
          if (systemMenuWin) handleRestoreWindow(systemMenuWin.windowId, 'restore')
        }}
        onMove={() => {
          if (!systemMenuWin) return
          focusWindow(systemMenuWin.windowId)
          setKeyboardWindowAction({
            windowId: systemMenuWin.windowId,
            kind: 'move',
            token: ++kbActionSeqRef.current,
          })
        }}
        onSize={() => {
          if (!systemMenuWin) return
          focusWindow(systemMenuWin.windowId)
          setKeyboardWindowAction({
            windowId: systemMenuWin.windowId,
            kind: 'size',
            token: ++kbActionSeqRef.current,
          })
        }}
        onMinimize={() => {
          if (systemMenuWin) handleMinimizeWindow(systemMenuWin.windowId)
        }}
        onMaximize={() => {
          if (systemMenuWin) handleRestoreWindow(systemMenuWin.windowId, 'maximize')
        }}
        onCloseWindow={() => {
          if (systemMenuWin) closeWindow(systemMenuWin.windowId)
        }}
      />

      <WindowZoomRectLayer
        animations={zoomAnimations}
        onComplete={handleZoomComplete}
      />

      {switcher ? (
        <WindowSwitcher
          items={switcher.items}
          selectedIndex={switcher.index}
          onSelect={(windowId) => {
            setSwitcher(null)
            handleRestoreWindow(windowId, 'focus')
          }}
        />
      ) : null}
      {dragGhosts.length > 0
        ? createPortal(
            dragGhosts.map((ghost) => (
              <div
                key={ghost.key}
                className="w95-drag-ghost"
                style={{ left: ghost.x, top: ghost.y }}
              >
                <img src={ghost.iconSrc} alt="" draggable={false} />
                <span>{ghost.name}</span>
              </div>
            )),
            document.body,
          )
        : null}
    </div>
  )
}

export default App
