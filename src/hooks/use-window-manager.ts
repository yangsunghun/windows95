import { useCallback, useMemo, useRef, useState } from 'react'
import { APP_MODULES, APPS_BY_ID, isAppId, type AppId } from '../apps/registry'
import type { AppLaunchParams } from '../apps/types'

export type ManagedWindow = {
  windowId: string
  appId: AppId
  launchParams?: AppLaunchParams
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

function hasLaunchTarget(params?: AppLaunchParams): boolean {
  return Boolean(params?.fileId || params?.folderId)
}

/**
 * Re-packs window z-indices into tight sequential slots (BASE_Z + 1 .. BASE_Z + N)
 * so repeated focus/open interactions can never outgrow shell chrome (taskbar, Start menu).
 */
function compactWindowZ(list: ManagedWindow[]): ManagedWindow[] {
  const ordered = [...list].sort((a, b) => a.zIndex - b.zIndex)
  const rankById = new Map<string, number>()
  ordered.forEach((win, index) => {
    rankById.set(win.windowId, BASE_Z + index + 1)
  })
  return list.map((win) => {
    const nextZ = rankById.get(win.windowId) ?? win.zIndex
    return win.zIndex === nextZ ? win : { ...win, zIndex: nextZ }
  })
}

export function useWindowManager() {
  const [windows, setWindows] = useState<ManagedWindow[]>(buildInitialWindows)
  const [windowsBlurred, setWindowsBlurred] = useState(false)
  const [startOpen, setStartOpen] = useState(false)

  const initialCount = useMemo(() => getInitialApps().length, [])
  const zCounterRef = useRef(BASE_Z + initialCount)
  const seqRef = useRef(initialCount)

  const openApp = useCallback((rawAppId: string, params?: AppLaunchParams) => {
    if (!isAppId(rawAppId)) return
    const app = APPS_BY_ID[rawAppId]
    const nextZ = ++zCounterRef.current
    const nextSeq = ++seqRef.current

    setStartOpen(false)
    setWindowsBlurred(false)

    setWindows((prev) => {
      if (params?.fileId) {
        const existing = prev.find(
          (w) => w.appId === rawAppId && w.launchParams?.fileId === params.fileId,
        )
        if (existing) {
          return compactWindowZ(
            prev.map((w) =>
              w.windowId === existing.windowId
                ? { ...w, minimized: false, zIndex: nextZ }
                : w,
            ),
          )
        }
      }

      if (params?.folderId && rawAppId === 'computer') {
        const existing = prev.find(
          (w) =>
            w.appId === 'computer' &&
            w.launchParams?.folderId === params.folderId &&
            !w.launchParams?.fileId,
        )
        if (existing) {
          return compactWindowZ(
            prev.map((w) =>
              w.windowId === existing.windowId
                ? { ...w, minimized: false, zIndex: nextZ, launchParams: params }
                : w,
            ),
          )
        }
      }

      if (!app.allowMultiple && !hasLaunchTarget(params)) {
        const existing = prev.find(
          (w) => w.appId === rawAppId && !hasLaunchTarget(w.launchParams),
        )
        if (existing) {
          return compactWindowZ(
            prev.map((w) =>
              w.windowId === existing.windowId
                ? { ...w, minimized: false, zIndex: nextZ }
                : w,
            ),
          )
        }
      }

      const sameAppCount = prev.filter((w) => w.appId === rawAppId).length
      const offset = (sameAppCount % 6) * CASCADE_STEP

      const created: ManagedWindow = {
        windowId: `${rawAppId}-${nextSeq}`,
        appId: rawAppId,
        launchParams: params,
        x: app.defaultX + offset,
        y: app.defaultY + offset,
        width: app.defaultWidth,
        height: app.defaultHeight,
        minimized: false,
        maximized: false,
        zIndex: nextZ,
      }
      return compactWindowZ([...prev, created])
    })
  }, [])

  const focusWindow = useCallback((windowId: string) => {
    const nextZ = ++zCounterRef.current
    setStartOpen(false)
    setWindowsBlurred(false)
    setWindows((prev) =>
      compactWindowZ(
        prev.map((w) =>
          w.windowId === windowId ? { ...w, zIndex: nextZ, minimized: false } : w,
        ),
      ),
    )
  }, [])

  const blurWindows = useCallback(() => {
    setWindowsBlurred(true)
  }, [])

  const closeWindow = useCallback((windowId: string) => {
    setWindows((prev) => compactWindowZ(prev.filter((w) => w.windowId !== windowId)))
  }, [])

  const closeAllWindows = useCallback(() => {
    zCounterRef.current = BASE_Z
    setStartOpen(false)
    setWindowsBlurred(false)
    setWindows([])
  }, [])

  const resetSessionWindows = useCallback(() => {
    const fresh = buildInitialWindows()
    zCounterRef.current = BASE_Z + fresh.length
    seqRef.current = fresh.length
    setStartOpen(false)
    setWindowsBlurred(false)
    setWindows(fresh)
  }, [])

  const minimizeWindow = useCallback((windowId: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.windowId === windowId ? { ...w, minimized: true } : w)),
    )
  }, [])

  const minimizeAllWindows = useCallback(() => {
    setStartOpen(false)
    setWindows((prev) => prev.map((w) => (w.minimized ? w : { ...w, minimized: true })))
  }, [])

  const restoreWindows = useCallback((windowIds: readonly string[]) => {
    if (windowIds.length === 0) return
    const idSet = new Set(windowIds)
    setStartOpen(false)
    setWindowsBlurred(false)
    setWindows((prev) =>
      prev.map((w) => (idSet.has(w.windowId) ? { ...w, minimized: false } : w)),
    )
  }, [])

  const toggleMaximize = useCallback((windowId: string) => {
    const nextZ = ++zCounterRef.current
    setStartOpen(false)
    setWindowsBlurred(false)
    setWindows((prev) =>
      compactWindowZ(
        prev.map((w) =>
          w.windowId === windowId
            ? { ...w, maximized: !w.maximized, minimized: false, zIndex: nextZ }
            : w,
        ),
      ),
    )
  }, [])

  const restoreWindow = useCallback((windowId: string) => {
    const nextZ = ++zCounterRef.current
    setStartOpen(false)
    setWindowsBlurred(false)
    setWindows((prev) =>
      compactWindowZ(
        prev.map((w) => {
          if (w.windowId !== windowId) return w
          if (w.minimized) {
            return { ...w, minimized: false, zIndex: nextZ }
          }
          return { ...w, maximized: false, minimized: false, zIndex: nextZ }
        }),
      ),
    )
  }, [])

  const maximizeWindow = useCallback((windowId: string) => {
    const nextZ = ++zCounterRef.current
    setStartOpen(false)
    setWindowsBlurred(false)
    setWindows((prev) =>
      compactWindowZ(
        prev.map((w) =>
          w.windowId === windowId
            ? { ...w, maximized: true, minimized: false, zIndex: nextZ }
            : w,
        ),
      ),
    )
  }, [])

  const moveWindow = useCallback((windowId: string, x: number, y: number) => {
    setWindows((prev) => {
      const target = prev.find((w) => w.windowId === windowId)
      if (!target || (target.x === x && target.y === y && !target.maximized)) return prev
      return prev.map((w) =>
        w.windowId === windowId ? { ...w, x, y, maximized: false } : w,
      )
    })
  }, [])

  const resizeWindow = useCallback((windowId: string, width: number, height: number) => {
    setWindows((prev) => {
      const target = prev.find((w) => w.windowId === windowId)
      if (!target || (target.width === width && target.height === height && !target.maximized)) {
        return prev
      }
      return prev.map((w) =>
        w.windowId === windowId ? { ...w, width, height, maximized: false } : w,
      )
    })
  }, [])

  const setWindowRect = useCallback(
    (windowId: string, x: number, y: number, width: number, height: number) => {
      setWindows((prev) => {
        const target = prev.find((w) => w.windowId === windowId)
        if (
          !target ||
          (target.x === x &&
            target.y === y &&
            target.width === width &&
            target.height === height &&
            !target.maximized)
        ) {
          return prev
        }
        return prev.map((w) =>
          w.windowId === windowId ? { ...w, x, y, width, height, maximized: false } : w,
        )
      })
    },
    [],
  )

  const setWindowTitle = useCallback((windowId: string, title: string) => {
    setWindows((prev) => {
      const target = prev.find((w) => w.windowId === windowId)
      if (!target || target.customTitle === title) return prev
      return prev.map((w) => (w.windowId === windowId ? { ...w, customTitle: title } : w))
    })
  }, [])

  const activeWindowId = useMemo(() => {
    if (windowsBlurred) return null
    let best: ManagedWindow | null = null
    for (const win of windows) {
      if (win.minimized) continue
      if (!best || win.zIndex > best.zIndex) best = win
    }
    return best ? best.windowId : null
  }, [windows, windowsBlurred])

  const closeStartMenu = useCallback(() => {
    setStartOpen(false)
  }, [])

  const toggleStart = useCallback(() => {
    setStartOpen((open) => {
      const next = !open
      if (next) setWindowsBlurred(true)
      return next
    })
  }, [])

  return {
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
  }
}