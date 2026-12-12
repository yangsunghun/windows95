import { useCallback, useMemo, useState } from 'react'
import { FS_FOLDER_ID } from '../fs'
import { useFs } from '../fs/use-fs'
import {
  DESKTOP_GRID_ORIGIN_X,
  DESKTOP_GRID_ORIGIN_Y,
  DESKTOP_GRID_STEP_X,
  DESKTOP_GRID_STEP_Y,
  DESKTOP_ICON_HEIGHT,
  DESKTOP_ICON_WIDTH,
  type Point,
} from './use-desktop-icons'

export function clampDesktopPoint(
  point: Point,
  workspaceWidth: number,
  workspaceHeight: number,
): Point {
  const maxX = Math.max(0, workspaceWidth - DESKTOP_ICON_WIDTH)
  const maxY = Math.max(0, workspaceHeight - DESKTOP_ICON_HEIGHT)
  return {
    x: Math.max(0, Math.min(maxX, Math.round(point.x))),
    y: Math.max(0, Math.min(maxY, Math.round(point.y))),
  }
}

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

function iconsOverlap(a: Point, b: Point): boolean {
  return (
    a.x < b.x + DESKTOP_ICON_WIDTH &&
    a.x + DESKTOP_ICON_WIDTH > b.x &&
    a.y < b.y + DESKTOP_ICON_HEIGHT &&
    a.y + DESKTOP_ICON_HEIGHT > b.y
  )
}

function nextFreePoint(
  used: readonly Point[],
  workspaceWidth: number,
  workspaceHeight: number,
): Point {
  const maxCols = Math.max(
    1,
    Math.floor((Math.max(workspaceWidth, DESKTOP_ICON_WIDTH) - DESKTOP_GRID_ORIGIN_X) / DESKTOP_GRID_STEP_X),
  )
  const maxRows = Math.max(
    1,
    Math.floor((Math.max(workspaceHeight, DESKTOP_ICON_HEIGHT) - DESKTOP_GRID_ORIGIN_Y) / DESKTOP_GRID_STEP_Y),
  )
  const scanCols = maxCols + used.length + 1

  for (let col = 0; col < scanCols; col += 1) {
    for (let row = 0; row < maxRows; row += 1) {
      const candidate = {
        x: DESKTOP_GRID_ORIGIN_X + col * DESKTOP_GRID_STEP_X,
        y: DESKTOP_GRID_ORIGIN_Y + row * DESKTOP_GRID_STEP_Y,
      }
      if (candidate.x + DESKTOP_ICON_WIDTH > workspaceWidth && col > 0) continue
      const taken = used.some((point) => iconsOverlap(point, candidate))
      if (!taken) return candidate
    }
  }

  return {
    x: DESKTOP_GRID_ORIGIN_X + scanCols * DESKTOP_GRID_STEP_X,
    y: DESKTOP_GRID_ORIGIN_Y,
  }
}

function mergePositionsForDesktop(
  prev: Record<string, Point>,
  desktopNodes: { id: string }[],
  occupied: readonly Point[],
  workspaceWidth: number,
  workspaceHeight: number,
  relocateOverlaps: boolean,
): { next: Record<string, Point>; changed: boolean } {
  let changed = false
  const next = { ...prev }
  if (relocateOverlaps) {
    for (const node of desktopNodes) {
      const point = next[node.id]
      if (!point) continue
      if (occupied.some((other) => iconsOverlap(point, other))) {
        delete next[node.id]
        changed = true
      }
    }
  }
  const used = [...Object.values(next), ...occupied]
  for (const node of desktopNodes) {
    if (next[node.id]) continue
    const point = nextFreePoint(used, workspaceWidth, workspaceHeight)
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

type DesktopFsIconOptions = {
  occupied?: readonly Point[]
  workspaceWidth?: number
  workspaceHeight?: number
}

export function useDesktopFsIcons({
  occupied = [],
  workspaceWidth = 1200,
  workspaceHeight = 800,
}: DesktopFsIconOptions = {}) {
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
  const [syncedKey, setSyncedKey] = useState('')
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)

  if (desktopKey !== syncedKey) {
    const relocateOverlaps = syncedKey === ''
    setSyncedKey(desktopKey)
    setPositions((prev) => {
      const { next, changed } = mergePositionsForDesktop(
        prev,
        desktopNodes,
        occupied,
        workspaceWidth,
        workspaceHeight,
        relocateOverlaps,
      )
      if (changed) savePositions(next)
      return changed ? next : prev
    })
  }

  const placeNode = useCallback((nodeId: string, point: Point, commit: boolean) => {
    setPositions((prev) => {
      const next = { ...prev, [nodeId]: point }
      if (commit) savePositions(next)
      return next
    })
  }, [])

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
    placeNode,
    setSelectedNodeId,
  }
}