export type Difficulty = 'beginner' | 'intermediate' | 'expert'

export type DifficultyConfig = {
  rows: number
  cols: number
  mines: number
}

export const CELL_SIZE = 20

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  beginner: { rows: 8, cols: 8, mines: 10 },
  intermediate: { rows: 16, cols: 16, mines: 40 },
  expert: { rows: 16, cols: 30, mines: 99 },
}

export type CellMark = 'none' | 'flag' | 'question'

export type Cell = {
  row: number
  col: number
  isMine: boolean
  isRevealed: boolean
  mark: CellMark
  adjacentMines: number
  exploded?: boolean
}

export type GameStatus = 'idle' | 'playing' | 'won' | 'lost'

export type BoardState = {
  difficulty: Difficulty
  rows: number
  cols: number
  totalMines: number
  cells: Cell[][]
  status: GameStatus
  flagsPlaced: number
  revealedSafeCount: number
}

const NEIGHBOR_DELTAS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
] as const

export function createEmptyBoard(difficulty: Difficulty): BoardState {
  const { rows, cols, mines } = DIFFICULTIES[difficulty]
  const cells: Cell[][] = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => ({
      row,
      col,
      isMine: false,
      isRevealed: false,
      mark: 'none',
      adjacentMines: 0,
    })),
  )

  return {
    difficulty,
    rows,
    cols,
    totalMines: mines,
    cells,
    status: 'idle',
    flagsPlaced: 0,
    revealedSafeCount: 0,
  }
}

function cloneCells(cells: Cell[][]): Cell[][] {
  return cells.map((row) => row.map((cell) => ({ ...cell })))
}

function placeMines(cells: Cell[][], totalMines: number, safeRow: number, safeCol: number): void {
  const rows = cells.length
  const cols = cells[0].length
  const candidates: [number, number][] = []

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === safeRow && c === safeCol) continue
      candidates.push([r, c])
    }
  }

  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = candidates[i]
    candidates[i] = candidates[j]
    candidates[j] = tmp
  }

  for (let i = 0; i < Math.min(totalMines, candidates.length); i++) {
    const [r, c] = candidates[i]
    cells[r][c].isMine = true
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (cells[r][c].isMine) continue
      let count = 0
      for (const [dr, dc] of NEIGHBOR_DELTAS) {
        const nr = r + dr
        const nc = c + dc
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && cells[nr][nc].isMine) {
          count++
        }
      }
      cells[r][c].adjacentMines = count
    }
  }
}

function finalizeWinOrContinue(
  state: BoardState,
  cells: Cell[][],
  revealedSafeCount: number,
  flagsPlaced: number,
): BoardState {
  const totalSafe = state.rows * state.cols - state.totalMines
  if (revealedSafeCount >= totalSafe) {
    let nextFlags = flagsPlaced
    for (const row of cells) {
      for (const cell of row) {
        if (cell.isMine && cell.mark !== 'flag') {
          cell.mark = 'flag'
          nextFlags++
        }
      }
    }
    return {
      ...state,
      cells,
      status: 'won',
      flagsPlaced: nextFlags,
      revealedSafeCount,
    }
  }

  return {
    ...state,
    cells,
    status: 'playing',
    flagsPlaced,
    revealedSafeCount,
  }
}

function revealFlood(
  cells: Cell[][],
  startRow: number,
  startCol: number,
): { revealedCount: number; hitMine: boolean } {
  const rows = cells.length
  const cols = cells[0].length
  const target = cells[startRow][startCol]

  if (target.isRevealed || target.mark === 'flag') {
    return { revealedCount: 0, hitMine: false }
  }

  if (target.isMine) {
    target.isRevealed = true
    target.exploded = true
    return { revealedCount: 0, hitMine: true }
  }

  let revealedCount = 0
  const queue: [number, number][] = [[startRow, startCol]]

  while (queue.length > 0) {
    const [r, c] = queue.shift()!
    const cell = cells[r][c]
    if (cell.isRevealed || cell.mark === 'flag' || cell.isMine) continue

    cell.isRevealed = true
    cell.mark = 'none'
    revealedCount++

    if (cell.adjacentMines === 0) {
      for (const [dr, dc] of NEIGHBOR_DELTAS) {
        const nr = r + dr
        const nc = c + dc
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          const next = cells[nr][nc]
          if (!next.isRevealed && next.mark !== 'flag' && !next.isMine) {
            queue.push([nr, nc])
          }
        }
      }
    }
  }

  return { revealedCount, hitMine: false }
}

function exposeAllMines(cells: Cell[][]): void {
  for (const row of cells) {
    for (const cell of row) {
      if (cell.isMine && cell.mark !== 'flag') {
        cell.isRevealed = true
      }
    }
  }
}

export function revealCell(state: BoardState, row: number, col: number): BoardState {
  if (state.status === 'won' || state.status === 'lost') return state

  const target = state.cells[row][col]
  if (target.isRevealed || target.mark === 'flag') return state

  const cells = cloneCells(state.cells)
  if (state.status === 'idle') {
    placeMines(cells, state.totalMines, row, col)
  }

  const { revealedCount, hitMine } = revealFlood(cells, row, col)
  if (hitMine) {
    exposeAllMines(cells)
    return {
      ...state,
      cells,
      status: 'lost',
    }
  }

  return finalizeWinOrContinue(
    state,
    cells,
    state.revealedSafeCount + revealedCount,
    state.flagsPlaced,
  )
}

export function chordCell(state: BoardState, row: number, col: number): BoardState {
  if (state.status !== 'playing') return state
  const target = state.cells[row][col]
  if (!target.isRevealed || target.adjacentMines === 0) return state

  let adjacentFlags = 0
  for (const [dr, dc] of NEIGHBOR_DELTAS) {
    const nr = row + dr
    const nc = col + dc
    if (
      nr >= 0 &&
      nr < state.rows &&
      nc >= 0 &&
      nc < state.cols &&
      state.cells[nr][nc].mark === 'flag'
    ) {
      adjacentFlags++
    }
  }

  if (adjacentFlags !== target.adjacentMines) return state

  const cells = cloneCells(state.cells)
  let totalRevealed = 0
  let hitMine = false

  for (const [dr, dc] of NEIGHBOR_DELTAS) {
    const nr = row + dr
    const nc = col + dc
    if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols) {
      const res = revealFlood(cells, nr, nc)
      totalRevealed += res.revealedCount
      if (res.hitMine) hitMine = true
    }
  }

  if (hitMine) {
    exposeAllMines(cells)
    return {
      ...state,
      cells,
      status: 'lost',
    }
  }

  if (totalRevealed === 0) return state

  return finalizeWinOrContinue(
    state,
    cells,
    state.revealedSafeCount + totalRevealed,
    state.flagsPlaced,
  )
}

export function cycleMark(state: BoardState, row: number, col: number): BoardState {
  if (state.status === 'won' || state.status === 'lost') return state
  const target = state.cells[row][col]
  if (target.isRevealed) return state

  const cells = cloneCells(state.cells)
  const cell = cells[row][col]
  let flagsPlaced = state.flagsPlaced

  if (cell.mark === 'none') {
    cell.mark = 'flag'
    flagsPlaced++
  } else if (cell.mark === 'flag') {
    cell.mark = 'question'
    flagsPlaced--
  } else {
    cell.mark = 'none'
  }

  return {
    ...state,
    cells,
    flagsPlaced,
  }
}

export function getWindowSizeForDifficulty(difficulty: Difficulty): {
  width: number
  height: number
} {
  const { rows, cols } = DIFFICULTIES[difficulty]
  const width = cols * CELL_SIZE + 30
  const height = rows * CELL_SIZE + 112
  return { width, height }
}
