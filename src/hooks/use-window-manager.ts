import { useCallback, useMemo, useRef, useState } from 'react'
import { APP_MODULES, APPS_BY_ID, isAppId, type AppId } from '../apps/registry'

export type ManagedWindow = {
  windowId: string
  appId: AppId
  customTitle?: string
  x: number
  y: number
  width: number
  height: number
  minimized: boolean
  maximized: boolean
  zIndex: number
}

const BASE_Z = 10
const CASCADE_STEP = 24

function getInitialApps() {
  return APP_MODULES.filter((app) =>
    app.shouldOpenOnLoad ? app.shouldOpenOnLoad() : Boolean(app.openOnLoad),
  )
}

function buildInitialWindows(): ManagedWindow[] {
  return getInitialApps().map((app, index) => ({
    windowId: `${app.id}-${index + 1}`,
    appId: app.id,
    x: app.defaultX,
    y: app.defaultY,
    width: app.defaultWidth,
    height: app.defaultHeight,
    minimized: false,
    maximized: false,
    zIndex: BASE_Z + index + 1,
  }))
}

export function useWindowManager() {
  const [windows, setWindows] = useState<ManagedWindow[]>(buildInitialWindows)
  const [startOpen, setStartOpen] = useState(false)
  const [selectedDesktopIcon, setSelectedDesktopIcon] = useState<AppId | null>(null)

  const initialCount = useMemo(() => getInitialApps().length, [])
  const zCounterRef = useRef(BASE_Z + initialCount)
  const seqRef = useRef(initialCount)

  const openApp = useCallback((rawAppId: string) => {
    if (!isAppId(rawAppId)) return
    const app = APPS_BY_ID[rawAppId]
    const nextZ = ++zCounterRef.current
    const nextSeq = ++seqRef.current

    setStartOpen(false)
    setSelectedDesktopIcon(rawAppId)

    setWindows((prev) => {
      if (!app.allowMultiple) {
        const existing = prev.find((w) => w.appId === rawAppId)
        if (existing) {
          return prev.map((w) =>
            w.windowId === existing.windowId
              ? { ...w, minimized: false, zIndex: nextZ }
              : w,
          )
        }
      }

      const sameAppCount = prev.filter((w) => w.appId === rawAppId).length
      const offset = (sameAppCount % 6) * CASCADE_STEP

      const created: ManagedWindow = {
        windowId: `${rawAppId}-${nextSeq}`,
        appId: rawAppId,
        x: app.defaultX + offset,
        y: app.defaultY + offset,
        width: app.defaultWidth,
        height: app.defaultHeight,
        minimized: false,
        maximized: false,
        zIndex: nextZ,
      }
      return [...prev, created]
    })
  }, [])

  const focusWindow = useCallback((windowId: string) => {
    const nextZ = ++zCounterRef.current
    setStartOpen(false)
    setWindows((prev) =>
      prev.map((w) =>
        w.windowId === windowId ? { ...w, zIndex: nextZ, minimized: false } : w,
      ),
    )
  }, [])

  const closeWindow = useCallback((windowId: string) => {
    setWindows((prev) => prev.filter((w) => w.windowId !== windowId))
  }, [])

  const minimizeWindow = useCallback((windowId: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.windowId === windowId ? { ...w, minimized: true } : w)),
    )
  }, [])

  const toggleMaximize = useCallback((windowId: string) => {
    setWindows((prev) =>
      prev.map((w) =>
        w.windowId === windowId
          ? { ...w, maximized: !w.maximized, minimized: false }
          : w,
      ),
    )
  }, [])

  const moveWindow = useCallback((windowId: string, x: number, y: number) => {
    setWindows((prev) =>
      prev.map((w) =>
        w.windowId === windowId ? { ...w, x, y, maximized: false } : w,
      ),
    )
  }, [])

  const resizeWindow = useCallback((windowId: string, width: number, height: number) => {
    setWindows((prev) =>
      prev.map((w) =>
        w.windowId === windowId ? { ...w, width, height, maximized: false } : w,
      ),
    )
  }, [])

  const setWindowRect = useCallback(
    (windowId: string, x: number, y: number, width: number, height: number) => {
      setWindows((prev) =>
        prev.map((w) =>
          w.windowId === windowId ? { ...w, x, y, width, height, maximized: false } : w,
        ),
      )
    },
    [],
  )

  const setWindowTitle = useCallback((windowId: string, title: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.windowId === windowId ? { ...w, customTitle: title } : w)),
    )
  }, [])

  const activeWindowId = useMemo(() => {
    let best: ManagedWindow | null = null
    for (const win of windows) {
      if (win.minimized) continue
      if (!best || win.zIndex > best.zIndex) best = win
    }
    return best ? best.windowId : null
  }, [windows])

  const clearDesktopSelection = useCallback(() => {
    setSelectedDesktopIcon(null)
    setStartOpen(false)
  }, [])

  const toggleStart = useCallback(() => {
    setStartOpen((open) => !open)
  }, [])

  return {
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
  }
}
