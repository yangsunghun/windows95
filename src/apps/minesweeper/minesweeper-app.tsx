import { useCallback, useEffect, useMemo, useState } from 'react'
import { Win95Alert } from '../../components/win95-alert'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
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

export function MinesweeperApp({ close, openApp, resize }: AppWindowProps) {
  const { t } = useI18n()
  const [board, setBoard] = useState<BoardState>(() => createEmptyBoard('beginner'))
  const [elapsed, setElapsed] = useState(0)
  const [tense, setTense] = useState(false)
  const [showAbout, setShowAbout] = useState(false)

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
      const { width, height } = getWindowSizeForDifficulty(difficulty)
      resize(width, height)
    },
    [resize],
  )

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
    [board.difficulty, close, openApp, startNewGame, t],
  )

  const remainingMines = board.totalMines - board.flagsPlaced
  const gameOver = board.status === 'won' || board.status === 'lost'

  return (
    <div className="w95-shell-app w95-mine-app">
      <Win95Menubar menus={menus} />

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
