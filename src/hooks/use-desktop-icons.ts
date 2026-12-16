import { useCallback, useState } from 'react'
import { DESKTOP_APPS, type AppId } from '../apps/registry'

export type Point = { x: number; y: number }
export type Rect = { x: number; y: number; width: number; height: number }

// Win95 desktop ListView metrics (SM_CXICONSPACING / SM_CYICONSPACING = 75px):
// 32px icon centered at x=33, icon top at y=4, labels wrap within a 75px cell.
export const DESKTOP_GRID_ORIGIN_X = 0
export const DESKTOP_GRID_ORIGIN_Y = 2
export const DESKTOP_GRID_STEP_X = 75
export const DESKTOP_GRID_STEP_Y = 75
export const DESKTOP_ICON_WIDTH = 66
export const DESKTOP_ICON_HEIGHT = 64

function buildColumnPositions(
  ids: readonly AppId[],
  workspaceHeight = 600,
): Record<AppId, Point> {
  const rowsPerCol = Math.max(
    1,
    Math.floor((workspaceHeight - DESKTOP_GRID_ORIGIN_Y) / DESKTOP_GRID_STEP_Y),
  )
  const positions = {} as Record<AppId, Point>
  ids.forEach((id, index) => {
    const col = Math.floor(index / rowsPerCol)
    const row = index % rowsPerCol
    positions[id] = {
      x: DESKTOP_GRID_ORIGIN_X + col * DESKTOP_GRID_STEP_X,
      y: DESKTOP_GRID_ORIGIN_Y + row * DESKTOP_GRID_STEP_Y,
    }
  })
  return positions
}

function rectsIntersect(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  )
}

const DEFAULT_ORDER: readonly AppId[] = DESKTOP_APPS.map((app) => app.id)

export function useDesktopIcons() {
  const [order, setOrder] = useState<AppId[]>(() => [...DEFAULT_ORDER])
  const [positions, setPositions] = useState<Record<AppId, Point>>(() =>
    buildColumnPositions(DEFAULT_ORDER),
  )
  const [selectedIds, setSelectedIds] = useState<Set<AppId>>(() => new Set())
  const [autoArrange, setAutoArrange] = useState(false)

  const selectSingle = useCallback((id: AppId, additive = false) => {
    setSelectedIds((prev) => {
      if (additive) {
        const next = new Set(prev)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      }
      return new Set([id])
    })
  }, [])

  const clearSelection = useCallback(() => {
    setSelectedIds((prev) => (prev.size === 0 ? prev : new Set()))
  }, [])

  const selectByRect = useCallback(
    (rect: Rect) => {
      const next = new Set<AppId>()
      for (const app of DESKTOP_APPS) {
        const pos = positions[app.id]
        if (!pos) continue
        const iconRect: Rect = {
          x: pos.x,
          y: pos.y,
          width: DESKTOP_ICON_WIDTH,
          height: DESKTOP_ICON_HEIGHT,
        }
        if (rectsIntersect(rect, iconRect)) {
          next.add(app.id)
        }
      }
      setSelectedIds(next)
    },
    [positions],
  )

  const moveIcons = useCallback(
    (
      origins: Record<string, Point>,
      dx: number,
      dy: number,
      workspaceWidth: number,
      workspaceHeight: number,
    ) => {
      const maxX = Math.max(0, workspaceWidth - DESKTOP_ICON_WIDTH)
      const maxY = Math.max(0, workspaceHeight - DESKTOP_ICON_HEIGHT)
      setPositions((prev) => {
        const next = { ...prev }
        for (const [id, origin] of Object.entries(origins)) {
          next[id as AppId] = {
            x: Math.max(0, Math.min(maxX, Math.round(origin.x + dx))),
            y: Math.max(0, Math.min(maxY, Math.round(origin.y + dy))),
          }
        }
        return next
      })
    },
    [],
  )

  const lineUpIcons = useCallback((workspaceWidth: number, workspaceHeight: number) => {
    const maxCols = Math.max(
      1,
      Math.floor((workspaceWidth - DESKTOP_GRID_ORIGIN_X) / DESKTOP_GRID_STEP_X),
    )
    const maxRows = Math.max(
      1,
      Math.floor((workspaceHeight - DESKTOP_GRID_ORIGIN_Y) / DESKTOP_GRID_STEP_Y),
    )
    setPositions((prev) => {
      const occupied = new Set<string>()
      const next = { ...prev }

      const sortedIds = [...DEFAULT_ORDER].sort((a, b) => {
        const pa = prev[a]
        const pb = prev[b]
        if (pa.x !== pb.x) return pa.x - pb.x
        return pa.y - pb.y
      })

      for (const id of sortedIds) {
        const pos = prev[id]
        let col = Math.max(
          0,
          Math.min(
            maxCols - 1,
            Math.round((pos.x - DESKTOP_GRID_ORIGIN_X) / DESKTOP_GRID_STEP_X),
          ),
        )
        let row = Math.max(
          0,
          Math.min(
            maxRows - 1,
            Math.round((pos.y - DESKTOP_GRID_ORIGIN_Y) / DESKTOP_GRID_STEP_Y),
          ),
        )

        while (occupied.has(`${col},${row}`)) {
          row += 1
          if (row >= maxRows) {
            row = 0
            col = (col + 1) % maxCols
          }
        }
        occupied.add(`${col},${row}`)
        next[id] = {
          x: DESKTOP_GRID_ORIGIN_X + col * DESKTOP_GRID_STEP_X,
          y: DESKTOP_GRID_ORIGIN_Y + row * DESKTOP_GRID_STEP_Y,
        }
      }
      return next
    })
  }, [])

  const finishDrag = useCallback(
    (workspaceHeight: number) => {
      if (!autoArrange) return
      setPositions(buildColumnPositions(order, workspaceHeight))
    },
    [autoArrange, order],
  )

  const arrangeByName = useCallback(
    (getLabel: (id: AppId) => string, workspaceHeight: number) => {
      const sorted = [...DEFAULT_ORDER].sort((a, b) =>
        getLabel(a).localeCompare(getLabel(b)),
      )
      setOrder(sorted)
      setPositions(buildColumnPositions(sorted, workspaceHeight))
    },
    [],
  )

  const arrangeByType = useCallback((workspaceHeight: number) => {
    const sorted = [...DEFAULT_ORDER]
    setOrder(sorted)
    setPositions(buildColumnPositions(sorted, workspaceHeight))
  }, [])

  const toggleAutoArrange = useCallback(
    (workspaceHeight: number) => {
      setAutoArrange((prev) => {
        const next = !prev
        if (next) {
          setPositions(buildColumnPositions(order, workspaceHeight))
        }
        return next
      })
    },
    [order],
  )

  return {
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
  }
}
