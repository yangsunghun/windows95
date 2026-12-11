export type PresetDifficulty = 'beginner' | 'intermediate' | 'expert'
export type Difficulty = PresetDifficulty | 'custom'

export type DifficultyConfig = {
  rows: number
  cols: number
  mines: number
}

export const CELL_SIZE = 20

export const CUSTOM_LIMITS = {
  minRows: 8,
  maxRows: 24,
  minCols: 8,
  maxCols: 30,
  minMines: 10,
} as const

export const DIFFICULTIES: Record<PresetDifficulty, DifficultyConfig> = {
  beginner: { rows: 8, cols: 8, mines: 10 },
  intermediate: { rows: 16, cols: 16, mines: 40 },
  expert: { rows: 16, cols: 30, mines: 99 },
}

export function isPresetDifficulty(difficulty: Difficulty): difficulty is PresetDifficulty {
  return difficulty === 'beginner' || difficulty === 'intermediate' || difficulty === 'expert'
}

export function getMaxMinesForSize(rows: number, cols: number): number {
  return Math.max(CUSTOM_LIMITS.minMines, (rows - 1) * (cols - 1))
}

export function clampCustomConfig(config: DifficultyConfig): DifficultyConfig {
  const rows = Math.max(
    CUSTOM_LIMITS.minRows,
    Math.min(CUSTOM_LIMITS.maxRows, Math.round(Number.isFinite(config.rows) ? config.rows : CUSTOM_LIMITS.minRows)),
  )
  const cols = Math.max(
    CUSTOM_LIMITS.minCols,
    Math.min(CUSTOM_LIMITS.maxCols, Math.round(Number.isFinite(config.cols) ? config.cols : CUSTOM_LIMITS.minCols)),
  )
  const maxMines = getMaxMinesForSize(rows, cols)
  const mines = Math.max(
    CUSTOM_LIMITS.minMines,
    Math.min(maxMines, Math.round(Number.isFinite(config.mines) ? config.mines : CUSTOM_LIMITS.minMines)),
  )
  return { rows, cols, mines }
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

export function createEmptyBoard(
  difficulty: Difficulty,
  customConfig?: DifficultyConfig,
): BoardState {
  const { rows, cols, mines } =
    difficulty === 'custom'
      ? clampCustomConfig(customConfig ?? DIFFICULTIES.beginner)
      : DIFFICULTIES[difficulty]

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

export function getChordPreviewKeys(state: BoardState, row: number, col: number): Set<string> {
  const keys = new Set<string>()
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const nr = row + dr
      const nc = col + dc
      if (nr < 0 || nr >= state.rows || nc < 0 || nc >= state.cols) continue
      const cell = state.cells[nr][nc]
      if (!cell.isRevealed && cell.mark !== 'flag') {
        keys.add(`${nr}-${nc}`)
      }
    }
  }
  return keys
}

export function cycleMark(
  state: BoardState,
  row: number,
  col: number,
  allowQuestionMarks = true,
): BoardState {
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
    cell.mark = allowQuestionMarks ? 'question' : 'none'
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

export function getWindowSizeForConfig(config: Pick<DifficultyConfig, 'rows' | 'cols'>): {
  width: number
  height: number
} {
  const width = config.cols * CELL_SIZE + 30
  const height = config.rows * CELL_SIZE + 112
  return { width, height }
}

export function getWindowSizeForDifficulty(
  difficulty: Difficulty,
  customConfig?: DifficultyConfig,
): {
  width: number
  height: number
} {
  const config =
    difficulty === 'custom'
      ? clampCustomConfig(customConfig ?? DIFFICULTIES.beginner)
      : DIFFICULTIES[difficulty]
  return getWindowSizeForConfig(config)
}
