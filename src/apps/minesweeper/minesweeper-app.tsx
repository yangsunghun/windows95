import { useCallback, useEffect, useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'
import {
  chordCell,
  createEmptyBoard,
  cycleMark,
  getWindowSizeForDifficulty,
  revealCell,
  type BoardState,
  type Difficulty,
} from './engine'
import { FlagGlyph, MineGlyph, SmileyGlyph, WrongFlagGlyph } from './glyphs'

function formatLcd(value: number): string {
  if (value < 0) {
    const clamped = Math.min(99, Math.abs(value))
    return `-${String(clamped).padStart(2, '0')}`
  }
  return String(Math.min(999, value)).padStart(3, '0')
}

export function MinesweeperApp({ close, resize }: AppWindowProps) {
  const { t } = useI18n()
  const [board, setBoard] = useState<BoardState>(() => createEmptyBoard('beginner'))
  const [elapsed, setElapsed] = useState(0)
  const [tense, setTense] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (board.status !== 'playing') return
    const id = window.setInterval(() => {
      setElapsed((prev) => (prev < 999 ? prev + 1 : 999))
    }, 1000)
    return () => window.clearInterval(id)
  }, [board.status])

  useEffect(() => {
    if (!tense) return
    const handleUp = () => setTense(false)
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleUp)
    return () => {
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleUp)
    }
  }, [tense])

  const startNewGame = useCallback(
    (difficulty: Difficulty) => {
      setBoard(createEmptyBoard(difficulty))
      setElapsed(0)
      setMenuOpen(false)
      const { width, height } = getWindowSizeForDifficulty(difficulty)
      resize(width, height)
    },
    [resize],
  )

  const remainingMines = board.totalMines - board.flagsPlaced
  const gameOver = board.status === 'won' || board.status === 'lost'

  return (
    <div
      className="w95-shell-app w95-mine-app"
      onMouseDown={() => {
        if (menuOpen) setMenuOpen(false)
      }}
      role="presentation"
    >
      <div className="w95-menubar">
        <div
          className="w95-menubar__dropdown-wrap"
          onMouseDown={(e) => e.stopPropagation()}
          role="presentation"
        >
          <button
            type="button"
            className={`w95-menubar__btn${menuOpen ? ' w95-menubar__btn--open' : ''}`}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {t('mine.menuGame')}
          </button>
          {menuOpen ? (
            <ul className="w95-dropdown w95-window-frame" role="menu">
              <li>
                <button
                  type="button"
                  className="w95-dropdown__item"
                  onClick={() => startNewGame(board.difficulty)}
                >
                  <span className="w95-dropdown__check" />
                  <span>{t('mine.newGame')}</span>
                </button>
              </li>
              <li className="w95-start-menu__divider" aria-hidden="true" />
              {(['beginner', 'intermediate', 'expert'] as const).map((diff) => {
                const labelKey =
                  diff === 'beginner'
                    ? 'mine.beginner'
                    : diff === 'intermediate'
                      ? 'mine.intermediate'
                      : 'mine.expert'
                return (
                  <li key={diff}>
                    <button
                      type="button"
                      className="w95-dropdown__item"
                      onClick={() => startNewGame(diff)}
                    >
                      <span className="w95-dropdown__check">
                        {board.difficulty === diff ? '✓' : ''}
                      </span>
                      <span>{t(labelKey)}</span>
                    </button>
                  </li>
                )
              })}
              <li className="w95-start-menu__divider" aria-hidden="true" />
              <li>
                <button type="button" className="w95-dropdown__item" onClick={close}>
                  <span className="w95-dropdown__check" />
                  <span>{t('mine.exit')}</span>
                </button>
              </li>
            </ul>
          ) : null}
        </div>
      </div>

      <div className="w95-mine-frame w95-window-frame">
        <div className="w95-mine-hud w95-tray">
          <div className="w95-mine-lcd" aria-label="Remaining mines">
            <span className="w95-mine-lcd__ghost" aria-hidden="true">
              888
            </span>
            <span className="w95-mine-lcd__val">{formatLcd(remainingMines)}</span>
          </div>

          <button
            type="button"
            className="w95-mine-face w95-bevel-out"
            aria-label={t('mine.newGame')}
            onClick={() => startNewGame(board.difficulty)}
          >
            <SmileyGlyph status={board.status} tense={tense} />
          </button>

          <div className="w95-mine-lcd" aria-label="Elapsed seconds">
            <span className="w95-mine-lcd__ghost" aria-hidden="true">
              888
            </span>
            <span className="w95-mine-lcd__val">{formatLcd(elapsed)}</span>
          </div>
        </div>

        <div
          className="w95-mine-grid w95-bevel-in"
          style={{ gridTemplateColumns: `repeat(${board.cols}, 20px)` }}
          onContextMenu={(e) => e.preventDefault()}
          role="grid"
          aria-label={t('app.minesweeper.title')}
        >
          {board.cells.map((row) =>
            row.map((cell) => {
              const isWrongFlag =
                board.status === 'lost' && cell.mark === 'flag' && !cell.isMine

              if (cell.isRevealed || isWrongFlag) {
                return (
                  <button
                    key={`${cell.row}-${cell.col}`}
                    type="button"
                    className={`w95-mine-cell w95-mine-cell--open${cell.exploded ? ' w95-mine-cell--boom' : ''}${cell.adjacentMines > 0 && !cell.isMine ? ` w95-mine-num--${cell.adjacentMines}` : ''}`}
                    onClick={() => {
                      if (cell.isRevealed && !cell.isMine && cell.adjacentMines > 0) {
                        setBoard((prev) => chordCell(prev, cell.row, cell.col))
                      }
                    }}
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    {isWrongFlag ? (
                      <WrongFlagGlyph />
                    ) : cell.isMine ? (
                      <MineGlyph />
                    ) : cell.adjacentMines > 0 ? (
                      cell.adjacentMines
                    ) : null}
                  </button>
                )
              }

              return (
                <button
                  key={`${cell.row}-${cell.col}`}
                  type="button"
                  className="w95-mine-cell w95-mine-cell--closed"
                  onPointerDown={(e) => {
                    if (e.button === 0 && !gameOver && cell.mark !== 'flag') {
                      setTense(true)
                    }
                  }}
                  onClick={() => {
                    setBoard((prev) => revealCell(prev, cell.row, cell.col))
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    setBoard((prev) => cycleMark(prev, cell.row, cell.col))
                  }}
                >
                  {cell.mark === 'flag' ? (
                    <FlagGlyph />
                  ) : cell.mark === 'question' ? (
                    <span className="w95-mine-question">?</span>
                  ) : null}
                </button>
              )
            }),
          )}
        </div>
      </div>
    </div>
  )
}
