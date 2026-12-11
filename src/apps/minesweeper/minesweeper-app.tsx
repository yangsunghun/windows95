import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Win95Alert } from '../../components/win95-alert'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { useI18n } from '../../i18n/use-i18n'
import { playSound } from '../../lib/sound-engine'
import type { AppWindowProps } from '../types'
import { BestTimesDialog, NewRecordDialog } from './best-times-dialog'
import { CustomFieldDialog } from './custom-dialog'
import {
  loadBestTimes,
  resetBestTimes,
  saveBestTimes,
  type BestTimesRecords,
} from './records'
import {
  CELL_SIZE,
  DIFFICULTIES,
  chordCell,
  createEmptyBoard,
  cycleMark,
  getChordPreviewKeys,
  getWindowSizeForDifficulty,
  isPresetDifficulty,
  revealCell,
  type BoardState,
  type Difficulty,
  type DifficultyConfig,
  type PresetDifficulty,
} from './engine'
import {
  FlagGlyph,
  MineGlyph,
  NumberGlyph,
  QuestionGlyph,
  SevenSegmentDisplay,
  SmileyGlyph,
  WrongFlagGlyph,
} from './glyphs'

const PREFS_STORAGE_KEY = 'w95.minesweeper.prefs.v1'

type MinePrefs = {
  allowQuestionMarks: boolean
}

function loadPrefs(): MinePrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY)
    if (!raw) return { allowQuestionMarks: true }
    const parsed = JSON.parse(raw) as Partial<MinePrefs>
    return {
      allowQuestionMarks:
        typeof parsed.allowQuestionMarks === 'boolean' ? parsed.allowQuestionMarks : true,
    }
  } catch {
    return { allowQuestionMarks: true }
  }
}

function savePrefs(prefs: MinePrefs): void {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // ignore storage quota errors
  }
}

type PressState = {
  mode: 'single' | 'chord'
  target: { row: number; col: number } | null
}

type PendingRecord = {
  difficulty: PresetDifficulty
  seconds: number
}

export function MinesweeperApp({ close, openApp, resize }: AppWindowProps) {
  const { t } = useI18n()
  const [customConfig, setCustomConfig] = useState<DifficultyConfig>(() => ({
    ...DIFFICULTIES.beginner,
  }))
  const [board, setBoard] = useState<BoardState>(() => createEmptyBoard('beginner'))
  const [elapsed, setElapsed] = useState(0)
  const [press, setPress] = useState<PressState | null>(null)
  const [allowQuestionMarks, setAllowQuestionMarks] = useState(() => loadPrefs().allowQuestionMarks)
  const [records, setRecords] = useState<BestTimesRecords>(loadBestTimes)

  const [showAbout, setShowAbout] = useState(false)
  const [showBestTimes, setShowBestTimes] = useState(false)
  const [showCustom, setShowCustom] = useState(false)
  const [pendingRecord, setPendingRecord] = useState<PendingRecord | null>(null)

  const boardRef = useRef(board)
  const elapsedRef = useRef(elapsed)
  const recordsRef = useRef(records)
  const pressRef = useRef<PressState | null>(press)

  useEffect(() => {
    boardRef.current = board
  }, [board])

  useEffect(() => {
    elapsedRef.current = elapsed
  }, [elapsed])

  useEffect(() => {
    recordsRef.current = records
  }, [records])

  useEffect(() => {
    pressRef.current = press
  }, [press])

  useEffect(() => {
    if (board.status !== 'playing') return
    const id = window.setInterval(() => {
      setElapsed((prev) => (prev < 999 ? prev + 1 : 999))
    }, 1000)
    return () => window.clearInterval(id)
  }, [board.status])

  const applyBoardAction = useCallback((transform: (current: BoardState) => BoardState) => {
    const prev = boardRef.current
    const next = transform(prev)
    if (next === prev) return
    boardRef.current = next
    setBoard(next)

    if (prev.status !== 'lost' && next.status === 'lost') {
      playSound('chord')
      return
    }

    if (prev.status !== 'won' && next.status === 'won') {
      playSound('chimes')
      if (isPresetDifficulty(next.difficulty)) {
        const finalSeconds = Math.min(999, Math.max(0, elapsedRef.current))
        const currentBest = recordsRef.current[next.difficulty].seconds
        if (finalSeconds < currentBest) {
          setPendingRecord({ difficulty: next.difficulty, seconds: finalSeconds })
        }
      }
    }
  }, [])

  const startNewGame = useCallback(
    (difficulty: Difficulty, nextCustom?: DifficultyConfig) => {
      const activeCustom = nextCustom ?? customConfig
      if (nextCustom) {
        setCustomConfig(nextCustom)
      }
      const nextBoard = createEmptyBoard(difficulty, activeCustom)
      boardRef.current = nextBoard
      setBoard(nextBoard)
      elapsedRef.current = 0
      setElapsed(0)
      pressRef.current = null
      setPress(null)
      const { width, height } = getWindowSizeForDifficulty(difficulty, activeCustom)
      resize(width, height)
    },
    [customConfig, resize],
  )

  const toggleQuestionMarks = useCallback(() => {
    setAllowQuestionMarks((prev) => {
      const next = !prev
      savePrefs({ allowQuestionMarks: next })
      return next
    })
  }, [])

  const handleResetRecords = useCallback(() => {
    const fresh = resetBestTimes()
    recordsRef.current = fresh
    setRecords(fresh)
  }, [])

  const handleSubmitRecord = useCallback(
    (name: string) => {
      if (!pendingRecord) return
      const next: BestTimesRecords = {
        ...recordsRef.current,
        [pendingRecord.difficulty]: {
          seconds: pendingRecord.seconds,
          name,
        },
      }
      saveBestTimes(next)
      recordsRef.current = next
      setRecords(next)
      setPendingRecord(null)
      setShowBestTimes(true)
    },
    [pendingRecord],
  )

  const commitPress = useCallback(() => {
    const active = pressRef.current
    if (!active) return
    pressRef.current = null
    setPress(null)

    const target = active.target
    if (!target) return
    const current = boardRef.current
    if (current.status === 'won' || current.status === 'lost') return

    const cell = current.cells[target.row]?.[target.col]
    if (!cell) return

    if (active.mode === 'chord') {
      if (cell.isRevealed && !cell.isMine && cell.adjacentMines > 0) {
        applyBoardAction((prev) => chordCell(prev, target.row, target.col))
      }
    } else if (!cell.isRevealed && cell.mark !== 'flag') {
      applyBoardAction((prev) => revealCell(prev, target.row, target.col))
    }
  }, [applyBoardAction])

  const cancelPress = useCallback(() => {
    if (!pressRef.current) return
    pressRef.current = null
    setPress(null)
  }, [])

  useEffect(() => {
    if (!press) return
    const handleUp = () => commitPress()
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', cancelPress)
    window.addEventListener('blur', cancelPress)
    return () => {
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', cancelPress)
      window.removeEventListener('blur', cancelPress)
    }
  }, [cancelPress, commitPress, press])

  const handleCellPointerDown = useCallback(
    (row: number, col: number, event: PointerEvent<HTMLButtonElement>) => {
      const current = boardRef.current
      if (current.status === 'won' || current.status === 'lost') return
      const cell = current.cells[row]?.[col]
      if (!cell) return

      const bothButtons = (event.buttons & 3) === 3

      // Middle click or Left+Right chord
      if (event.button === 1 || bothButtons) {
        event.preventDefault()
        const nextPress: PressState = { mode: 'chord', target: { row, col } }
        pressRef.current = nextPress
        setPress(nextPress)
        return
      }

      // Pure right click: toggle flag / question mark immediately
      if (event.button === 2) {
        event.preventDefault()
        if (!cell.isRevealed) {
          applyBoardAction((prev) => cycleMark(prev, row, col, allowQuestionMarks))
        }
        return
      }

      // Left click
      if (event.button === 0) {
        if (cell.isRevealed) {
          if (!cell.isMine && cell.adjacentMines > 0) {
            const nextPress: PressState = { mode: 'chord', target: { row, col } }
            pressRef.current = nextPress
            setPress(nextPress)
          }
        } else {
          const nextPress: PressState = { mode: 'single', target: { row, col } }
          pressRef.current = nextPress
          setPress(nextPress)
        }
      }
    },
    [allowQuestionMarks, applyBoardAction],
  )

  const handleCellPointerEnter = useCallback((row: number, col: number) => {
    const active = pressRef.current
    if (!active) return
    const nextPress: PressState = { ...active, target: { row, col } }
    pressRef.current = nextPress
    setPress(nextPress)
  }, [])

  const handleGridPointerLeave = useCallback(() => {
    const active = pressRef.current
    if (!active || active.target === null) return
    const nextPress: PressState = { ...active, target: null }
    pressRef.current = nextPress
    setPress(nextPress)
  }, [])

  const pressedKeys = useMemo<Set<string>>(() => {
    if (!press || !press.target || board.status === 'won' || board.status === 'lost') {
      return new Set()
    }
    const { row, col } = press.target
    if (press.mode === 'chord') {
      return getChordPreviewKeys(board, row, col)
    }
    const cell = board.cells[row]?.[col]
    if (cell && !cell.isRevealed && cell.mark !== 'flag') {
      return new Set([`${row}-${col}`])
    }
    return new Set()
  }, [board, press])

  const menus = useMemo<MenubarMenu[]>(
    () => [
      {
        id: 'game',
        label: t('mine.menuGame'),
        items: [
          {
            label: t('mine.newGame'),
            shortcut: 'F2',
            onSelect: () => startNewGame(board.difficulty),
          },
          { type: 'divider' },
          {
            label: t('mine.beginner'),
            checked: board.difficulty === 'beginner',
            onSelect: () => startNewGame('beginner'),
          },
          {
            label: t('mine.intermediate'),
            checked: board.difficulty === 'intermediate',
            onSelect: () => startNewGame('intermediate'),
          },
          {
            label: t('mine.expert'),
            checked: board.difficulty === 'expert',
            onSelect: () => startNewGame('expert'),
          },
          {
            label: t('mine.custom'),
            checked: board.difficulty === 'custom',
            onSelect: () => setShowCustom(true),
          },
          { type: 'divider' },
          {
            label: t('mine.marks'),
            checked: allowQuestionMarks,
            onSelect: toggleQuestionMarks,
          },
          { type: 'divider' },
          {
            label: t('mine.bestTimes'),
            onSelect: () => setShowBestTimes(true),
          },
          { type: 'divider' },
          { label: t('mine.exit'), onSelect: close },
        ],
      },
      {
        id: 'help',
        label: t('menu.help'),
        items: [
          { label: t('menu.helpTopics'), onSelect: () => openApp('help') },
          { type: 'divider' },
          { label: t('menu.aboutMinesweeper'), onSelect: () => setShowAbout(true) },
        ],
      },
    ],
    [allowQuestionMarks, board.difficulty, close, openApp, startNewGame, t, toggleQuestionMarks],
  )

  const remainingMines = board.totalMines - board.flagsPlaced
  const gameOver = board.status === 'won' || board.status === 'lost'
  const isTense = Boolean(press && !gameOver)

  return (
    <div
      className="w95-shell-app w95-mine-app"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'F2') {
          e.preventDefault()
          startNewGame(board.difficulty)
        }
      }}
    >
      <Win95Menubar menus={menus} />

      <div className="w95-mine-frame">
        <div className="w95-mine-hud">
          <SevenSegmentDisplay value={remainingMines} ariaLabel="Remaining mines" />

          <button
            type="button"
            className="w95-mine-face"
            aria-label={t('mine.newGame')}
            onClick={() => startNewGame(board.difficulty)}
          >
            <SmileyGlyph status={board.status} tense={isTense} />
          </button>

          <SevenSegmentDisplay value={elapsed} ariaLabel="Elapsed seconds" />
        </div>

        <div
          className="w95-mine-grid"
          style={{ gridTemplateColumns: `repeat(${board.cols}, ${CELL_SIZE}px)` }}
          onContextMenu={(e) => e.preventDefault()}
          onPointerLeave={handleGridPointerLeave}
          role="grid"
          aria-label={t('app.minesweeper.title')}
        >
          {board.cells.map((row) =>
            row.map((cell) => {
              const cellKey = `${cell.row}-${cell.col}`
              const isWrongFlag =
                board.status === 'lost' && cell.mark === 'flag' && !cell.isMine

              if (cell.isRevealed || isWrongFlag) {
                const topCell = cell.row > 0 ? board.cells[cell.row - 1][cell.col] : null
                const leftCell = cell.col > 0 ? board.cells[cell.row][cell.col - 1] : null
                const topIsOpen =
                  topCell !== null &&
                  (topCell.isRevealed ||
                    (board.status === 'lost' && topCell.mark === 'flag' && !topCell.isMine))
                const leftIsOpen =
                  leftCell !== null &&
                  (leftCell.isRevealed ||
                    (board.status === 'lost' && leftCell.mark === 'flag' && !leftCell.isMine))
                const dotClass =
                  topIsOpen && leftIsOpen
                    ? ' w95-mine-cell--dot-tl'
                    : topIsOpen
                      ? ' w95-mine-cell--dot-t'
                      : leftIsOpen
                        ? ' w95-mine-cell--dot-l'
                        : ''

                return (
                  <button
                    key={cellKey}
                    type="button"
                    className={`w95-mine-cell w95-mine-cell--open${dotClass}${cell.exploded ? ' w95-mine-cell--boom' : ''}`}
                    onPointerDown={(e) => handleCellPointerDown(cell.row, cell.col, e)}
                    onPointerEnter={() => handleCellPointerEnter(cell.row, cell.col)}
                    onClick={(e) => {
                      if (e.detail === 0 && cell.isRevealed && !cell.isMine && cell.adjacentMines > 0) {
                        applyBoardAction((prev) => chordCell(prev, cell.row, cell.col))
                      }
                    }}
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    {isWrongFlag ? (
                      <WrongFlagGlyph />
                    ) : cell.isMine ? (
                      <MineGlyph />
                    ) : cell.adjacentMines > 0 ? (
                      <NumberGlyph value={cell.adjacentMines} />
                    ) : null}
                  </button>
                )
              }

              const isPressed = pressedKeys.has(cellKey)

              return (
                <button
                  key={cellKey}
                  type="button"
                  className={`w95-mine-cell ${isPressed ? 'w95-mine-cell--pressed' : 'w95-mine-cell--closed'}`}
                  onPointerDown={(e) => handleCellPointerDown(cell.row, cell.col, e)}
                  onPointerEnter={() => handleCellPointerEnter(cell.row, cell.col)}
                  onClick={(e) => {
                    if (e.detail === 0) {
                      applyBoardAction((prev) => revealCell(prev, cell.row, cell.col))
                    }
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  {cell.mark === 'flag' ? (
                    <FlagGlyph />
                  ) : cell.mark === 'question' ? (
                    <QuestionGlyph />
                  ) : null}
                </button>
              )
            }),
          )}
        </div>
      </div>

      {showCustom ? (
        <CustomFieldDialog
          initialConfig={{
            rows: board.rows,
            cols: board.cols,
            mines: board.totalMines,
          }}
          onConfirm={(config) => {
            setShowCustom(false)
            startNewGame('custom', config)
          }}
          onCancel={() => setShowCustom(false)}
        />
      ) : null}

      {pendingRecord ? (
        <NewRecordDialog
          difficulty={pendingRecord.difficulty}
          onSubmit={handleSubmitRecord}
        />
      ) : null}

      {showBestTimes ? (
        <BestTimesDialog
          records={records}
          onReset={handleResetRecords}
          onClose={() => setShowBestTimes(false)}
        />
      ) : null}

      {showAbout ? (
        <Win95Alert
          title={t('app.minesweeper.title')}
          message={t('minesweeper.aboutMessage')}
          type="info"
          okLabel={t('common.ok')}
          onClose={() => setShowAbout(false)}
        />
      ) : null}
    </div>
  )
}
