const STORAGE_KEY = 'w95.explorer.icon-pos.v1'

export const FOLDER_ICON_CELL_X = 75
export const FOLDER_ICON_CELL_Y = 70
const ORIGIN = 4

export type IconPoint = { x: number; y: number }

type FolderSlot = {
  autoArrange: boolean
  positions: Record<string, IconPoint>
}

export type IconLayoutStore = Record<string, FolderSlot>

export function loadIconLayout(): IconLayoutStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as IconLayoutStore
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveIconLayout(store: IconLayoutStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Quota or private mode: the in-memory layout still works for this session.
  }
}

function columnsFor(width: number): number {
  return Math.max(1, Math.floor((Math.max(width, FOLDER_ICON_CELL_X) - 8) / FOLDER_ICON_CELL_X))
}

export function gridPoint(index: number, width: number): IconPoint {
  const cols = columnsFor(width)
  return {
    x: ORIGIN + (index % cols) * FOLDER_ICON_CELL_X,
    y: ORIGIN + Math.floor(index / cols) * FOLDER_ICON_CELL_Y,
  }
}

export function orderByPosition(ids: string[], positions: Record<string, IconPoint>): string[] {
  const known = ids
    .filter((id) => positions[id])
    .sort((a, b) => {
      const pa = positions[a]
      const pb = positions[b]
      return pa.y - pb.y || pa.x - pb.x
    })
  return [...known, ...ids.filter((id) => !positions[id])]
}

/** Insert `movingId` at the grid cell nearest `point`, then return the packed order. */
export function reorderToCell(
  ids: string[],
  positions: Record<string, IconPoint>,
  movingId: string,
  point: IconPoint,
  width: number,
): string[] {
  const cols = columnsFor(width)
  const col = Math.min(cols - 1, Math.max(0, Math.round((point.x - ORIGIN) / FOLDER_ICON_CELL_X)))
  const row = Math.max(0, Math.round((point.y - ORIGIN) / FOLDER_ICON_CELL_Y))
  const ordered = orderByPosition(
    ids.filter((id) => id !== movingId),
    positions,
  )
  ordered.splice(Math.min(ordered.length, row * cols + col), 0, movingId)
  return ordered
}

export function sameIconPositions(
  a: Record<string, IconPoint>,
  b: Record<string, IconPoint>,
): boolean {
  const aKeys = Object.keys(a)
  const bKeys = Object.keys(b)
  if (aKeys.length !== bKeys.length) return false
  return aKeys.every((id) => b[id] && a[id].x === b[id].x && a[id].y === b[id].y)
}

export function gridPositions(ids: string[], width: number): Record<string, IconPoint> {
  const positions: Record<string, IconPoint> = {}
  ids.forEach((id, index) => {
    positions[id] = gridPoint(index, width)
  })
  return positions
}

export function nextFreePoint(used: IconPoint[], width: number): IconPoint {
  for (let index = 0; index < 500; index += 1) {
    const point = gridPoint(index, width)
    const blocked = used.some(
      (other) =>
        Math.abs(other.x - point.x) < FOLDER_ICON_CELL_X - 4 &&
        Math.abs(other.y - point.y) < FOLDER_ICON_CELL_Y - 4,
    )
    if (!blocked) return point
  }
  return gridPoint(used.length, width)
}

/** Snap each icon to the nearest grid cell, keeping the current visual order. */
export function lineUpPositions(
  ids: string[],
  positions: Record<string, IconPoint>,
  width: number,
): Record<string, IconPoint> {
  const cols = columnsFor(width)
  const occupied = new Set<string>()
  const sorted = [...ids].sort((a, b) => {
    const pa = positions[a] ?? { x: 0, y: 0 }
    const pb = positions[b] ?? { x: 0, y: 0 }
    return pa.y - pb.y || pa.x - pb.x
  })
  const next: Record<string, IconPoint> = {}
  for (const id of sorted) {
    const current = positions[id] ?? { x: ORIGIN, y: ORIGIN }
    let col = Math.min(cols - 1, Math.max(0, Math.round((current.x - ORIGIN) / FOLDER_ICON_CELL_X)))
    let row = Math.max(0, Math.round((current.y - ORIGIN) / FOLDER_ICON_CELL_Y))
    while (occupied.has(`${col},${row}`)) {
      col += 1
      if (col >= cols) {
        col = 0
        row += 1
      }
    }
    occupied.add(`${col},${row}`)
    next[id] = {
      x: ORIGIN + col * FOLDER_ICON_CELL_X,
      y: ORIGIN + row * FOLDER_ICON_CELL_Y,
    }
  }
  return next
}

export function canvasSize(positions: Record<string, IconPoint>): { width: number; height: number } {
  let width = 0
  let height = 0
  for (const point of Object.values(positions)) {
    width = Math.max(width, point.x + FOLDER_ICON_CELL_X)
    height = Math.max(height, point.y + FOLDER_ICON_CELL_Y)
  }
  return { width, height }
}
