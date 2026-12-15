export type NavDirection = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'

export type SpatialItem<T> = {
  id: T
  cx: number
  cy: number
}

const DIR_VEC: Record<NavDirection, readonly [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
}

export function isNavDirection(key: string): key is NavDirection {
  return key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight'
}

/**
 * Authentic Windows 95 spatial 2D ListView arrow-key neighbor picker.
 * Strongly favors aligned icons in the same column/row, falling back to nearest neighbor in the pressed half-plane.
 */
export function findSpatialNeighbor<T>(
  items: readonly SpatialItem<T>[],
  currentId: T | null,
  direction: NavDirection,
  equals: (a: T, b: T) => boolean = (a, b) => a === b,
): T | null {
  if (items.length === 0) return null

  const current = currentId !== null ? items.find((item) => equals(item.id, currentId)) : undefined
  if (!current) {
    // Pick top-leftmost icon when nothing is focused yet
    let first = items[0]
    for (const item of items) {
      if (item.cx < first.cx - 8 || (Math.abs(item.cx - first.cx) <= 8 && item.cy < first.cy)) {
        first = item
      }
    }
    return first.id
  }

  const [dx, dy] = DIR_VEC[direction]
  let bestId: T | null = null
  let bestScore = Infinity

  for (const item of items) {
    if (equals(item.id, current.id)) continue
    const vx = item.cx - current.cx
    const vy = item.cy - current.cy
    const primary = vx * dx + vy * dy
    if (primary <= 4) continue
    const perp = Math.abs(vx * dy - vy * dx)
    const score = primary + perp * 2.4
    if (score < bestScore) {
      bestScore = score
      bestId = item.id
    }
  }

  return bestId
}
