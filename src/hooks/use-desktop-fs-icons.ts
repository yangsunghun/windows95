import { useCallback, useMemo, useState } from 'react'
import { FS_FOLDER_ID } from '../fs'
import { useFs } from '../fs/use-fs'
import {
  DESKTOP_GRID_ORIGIN_X,
  DESKTOP_GRID_ORIGIN_Y,
  DESKTOP_GRID_STEP_X,
  DESKTOP_GRID_STEP_Y,
  type Point,
} from './use-desktop-icons'

const STORAGE_KEY = 'w95.desktop.fs-pos.v1'

function loadPositions(): Record<string, Point> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Record<string, Point>
  } catch {
    return {}
  }
}

function savePositions(positions: Record<string, Point>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(positions))
  } catch {
    // ignore
  }
}

function nextFreePoint(
  used: Point[],
  workspaceWidth: number,
  workspaceHeight: number,
): Point {
  const maxCols = Math.max(
    1,
    Math.floor((workspaceWidth - DESKTOP_GRID_ORIGIN_X) / DESKTOP_GRID_STEP_X),
  )
  const maxRows = Math.max(
    1,
    Math.floor((workspaceHeight - DESKTOP_GRID_ORIGIN_Y) / DESKTOP_GRID_STEP_Y),
  )

  for (let col = 0; col < maxCols; col += 1) {
    for (let row = 0; row < maxRows; row += 1) {
      const candidate = {
        x: DESKTOP_GRID_ORIGIN_X + col * DESKTOP_GRID_STEP_X,
        y: DESKTOP_GRID_ORIGIN_Y + row * DESKTOP_GRID_STEP_Y,
      }
      const taken = used.some((p) => p.x === candidate.x && p.y === candidate.y)
      if (!taken) return candidate
    }
  }
  return { x: DESKTOP_GRID_ORIGIN_X, y: DESKTOP_GRID_ORIGIN_Y }
}

function mergePositionsForDesktop(
  prev: Record<string, Point>,
  desktopNodes: { id: string }[],
): { next: Record<string, Point>; changed: boolean } {
  let changed = false
  const next = { ...prev }
  const used = Object.values(next)
  for (const node of desktopNodes) {
    if (next[node.id]) continue
    const point = nextFreePoint(used, 1200, 800)
    next[node.id] = point
    used.push(point)
    changed = true
  }
  for (const id of Object.keys(next)) {
    if (!desktopNodes.some((node) => node.id === id)) {
      delete next[id]
      changed = true
    }
  }
  return { next, changed }
}

export function useDesktopFsIcons() {
  const { listChildren } = useFs()
  const desktopNodes = useMemo(
    () => listChildren(FS_FOLDER_ID.DESKTOP),
    [listChildren],
  )

  const desktopKey = useMemo(
    () => desktopNodes.map((node) => node.id).sort().join('|'),
    [desktopNodes],
  )

  const [positions, setPositions] = useState(loadPositions)
  const [syncedKey, setSyncedKey] = useState(desktopKey)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)

  if (desktopKey !== syncedKey) {
    setSyncedKey(desktopKey)
    setPositions((prev) => {
      const { next, changed } = mergePositionsForDesktop(prev, desktopNodes)
      if (changed) savePositions(next)
      return changed ? next : prev
    })
  }

  const persist = useCallback((next: Record<string, Point>) => {
    setPositions(next)
    savePositions(next)
  }, [])

  const moveNode = useCallback(
    (nodeId: string, point: Point) => {
      persist({ ...positions, [nodeId]: point })
    },
    [persist, positions],
  )

  const clearSelection = useCallback(() => setSelectedNodeId(null), [])

  const selectNode = useCallback((nodeId: string, additive = false) => {
    setSelectedNodeId((prev) => {
      if (!additive) return nodeId
      return prev === nodeId ? null : nodeId
    })
  }, [])

  return {
    desktopNodes,
    positions,
    selectedNodeId,
    selectNode,
    clearSelection,
    moveNode,
    setSelectedNodeId,
  }
}