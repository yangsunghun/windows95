import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Win95Alert } from '../../components/win95-alert'
import { Win95Button } from '../../components/win95-button'
import { Win95Dialog } from '../../components/win95-dialog'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { useI18n } from '../../i18n/use-i18n'
import { playSound } from '../../lib/sound-engine'
import type { AppWindowProps } from '../types'
import { CardBackArt, CardFaceArt } from './card-art'
import { CARD_HEIGHT, CARD_WIDTH } from './card-canvas'
import { DeckBackDialog, SolitaireOptionsDialog } from './dialogs'
import {
  canAutoComplete,
  canMoveCards,
  createNewGame,
  drawFromStock,
  getMovableCards,
  loadSolitairePrefs,
  moveCards,
  saveSolitairePrefs,
  stepAutoComplete,
  tryAutoMoveToFoundation,
  type Card,
  type DropTarget,
  type PileLocation,
  type SolitairePrefs,
  type SolitaireState,
} from './engine'
import { SolitaireVictoryCanvas } from './victory-canvas'

const FACE_DOWN_OFFSET = 10
const FACE_UP_OFFSET = 22
const WASTE_FAN_OFFSET = 16
const DRAG_THRESHOLD = 4

type ActiveDrag = {
  source: PileLocation
  cards: Card[]
  startClientX: number
  startClientY: number
  offsetX: number
  offsetY: number
  boardX: number
  boardY: number
  dragging: boolean
}

function sameLocation(a: PileLocation | null, b: PileLocation): boolean {
  if (!a || a.zone !== b.zone) return false
  if (a.zone === 'waste' && b.zone === 'waste') return true
  if (a.zone === 'foundation' && b.zone === 'foundation') return a.index === b.index
  if (a.zone === 'tableau' && b.zone === 'tableau') {
    return a.index === b.index && a.cardIndex === b.cardIndex
  }
  return false
}

function rectIntersectionArea(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  b: DOMRect,
): number {
  const xOverlap = Math.max(0, Math.min(ax + aw, b.right) - Math.max(ax, b.left))
  const yOverlap = Math.max(0, Math.min(ay + ah, b.bottom) - Math.max(ay, b.top))
  return xOverlap * yOverlap
}

export function SolitaireApp({ close, openApp }: AppWindowProps) {
  const { t } = useI18n()
  const [prefs, setPrefs] = useState<SolitairePrefs>(loadSolitairePrefs)
  const [game, setGame] = useState<SolitaireState>(() => createNewGame())
  const [undoStack, setUndoStack] = useState<SolitaireState[]>([])
  const [selected, setSelected] = useState<PileLocation | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [autoCompleting, setAutoCompleting] = useState(false)
  const [showVictoryCascade, setShowVictoryCascade] = useState(false)
  const [showDealAgain, setShowDealAgain] = useState(false)

  const [showDeckDialog, setShowDeckDialog] = useState(false)
  const [showOptionsDialog, setShowOptionsDialog] = useState(false)
  const [showAbout, setShowAbout] = useState(false)

  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null)
  const dragRef = useRef<ActiveDrag | null>(null)

  const boardRef = useRef<HTMLDivElement>(null)
  const foundationRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null])
  const tableauRefs = useRef<Array<HTMLDivElement | null>>([
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ])

  const gameRef = useRef(game)
  const prefsRef = useRef(prefs)

  useEffect(() => {
    gameRef.current = game
  }, [game])

  useEffect(() => {
    prefsRef.current = prefs
  }, [prefs])

  const [foundationOrigins, setFoundationOrigins] = useState<Array<{ x: number; y: number }>>([])

  const commitState = useCallback((next: SolitaireState, prev: SolitaireState) => {
    setUndoStack((stack) => [...stack.slice(-29), prev])
    setGame(next)
    setSelected(null)
    if (next.won && !prev.won) {
      setAutoCompleting(false)
      playSound('startup')
      const boardRect = boardRef.current?.getBoundingClientRect()
      if (boardRect) {
        const origins = foundationRefs.current.map((el, idx) => {
          if (!el) return { x: 260 + idx * (CARD_WIDTH + 12), y: 12 }
          const r = el.getBoundingClientRect()
          return { x: r.left - boardRect.left, y: r.top - boardRect.top }
        })
        setFoundationOrigins(origins)
      }
      setShowVictoryCascade(true)
    } else {
      playSound('click')
    }
  }, [])

  const handleDealNew = useCallback(() => {
    setGame(createNewGame())
    setUndoStack([])
    setSelected(null)
    setElapsed(0)
    setAutoCompleting(false)
    setShowVictoryCascade(false)
    setShowDealAgain(false)
    playSound('click')
  }, [])

  const handleUndo = useCallback(() => {
    setAutoCompleting(false)
    setUndoStack((stack) => {
      if (stack.length === 0) return stack
      const prev = stack[stack.length - 1]
      setGame(prev)
      setSelected(null)
      playSound('click')
      return stack.slice(0, -1)
    })
  }, [])

  // Timed game seconds ticker
  const timerRunning = prefs.timed && game.moves > 0 && !game.won
  useEffect(() => {
    if (!timerRunning) return
    const id = window.setInterval(() => {
      setElapsed((sec) => {
        const nextSec = sec + 1
        // Classic Win95 standard timed penalty: -2 points every 10 seconds
        if (prefsRef.current.scoring === 'standard' && nextSec % 10 === 0) {
          setGame((g) => (g.won ? g : { ...g, score: Math.max(0, g.score - 2) }))
        }
        return nextSec
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [timerRunning])

  // Auto-complete ticker
  useEffect(() => {
    if (!autoCompleting) return
    const id = window.setTimeout(() => {
      const curr = gameRef.current
      const next = stepAutoComplete(curr, prefsRef.current.scoring)
      if (!next) {
        setAutoCompleting(false)
        return
      }
      commitState(next, curr)
    }, 70)
    return () => window.clearTimeout(id)
  }, [autoCompleting, game, commitState])

  // Keyboard shortcuts (F2 new game, Ctrl+Z undo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showDeckDialog || showOptionsDialog || showAbout || showDealAgain) return
      if (e.key === 'F2') {
        e.preventDefault()
        handleDealNew()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        handleUndo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleDealNew, handleUndo, showAbout, showDealAgain, showDeckDialog, showOptionsDialog])

  const handleStockClick = () => {
    if (game.won || autoCompleting) return
    const next = drawFromStock(game, prefs.drawCount, prefs.scoring)
    if (next !== game) {
      commitState(next, game)
    }
  }

  const handleAutoMoveFoundation = useCallback(
    (source: PileLocation) => {
      if (gameRef.current.won || autoCompleting) return
      const next = tryAutoMoveToFoundation(
        gameRef.current,
        source,
        prefsRef.current.scoring,
      )
      if (next) {
        commitState(next, gameRef.current)
      }
    },
    [autoCompleting, commitState],
  )

  const tryMoveSelectedTo = useCallback(
    (target: DropTarget): boolean => {
      if (!selected) return false
      const next = moveCards(gameRef.current, selected, target, prefsRef.current.scoring)
      if (next) {
        commitState(next, gameRef.current)
        return true
      }
      return false
    },
    [selected, commitState],
  )

  const handleCardClickAfterTap = useCallback(
    (source: PileLocation) => {
      if (selected) {
        if (sameLocation(selected, source)) {
          setSelected(null)
          return
        }
        // Try moving the previously selected card(s) onto this clicked pile
        if (source.zone === 'tableau') {
          if (tryMoveSelectedTo({ zone: 'tableau', index: source.index })) return
        } else if (source.zone === 'foundation') {
          if (tryMoveSelectedTo({ zone: 'foundation', index: source.index })) return
        }
      }
      setSelected(source)
    },
    [selected, tryMoveSelectedTo],
  )

  const resolveBestDropTarget = useCallback(
    (drag: ActiveDrag): DropTarget | null => {
      const boardRect = boardRef.current?.getBoundingClientRect()
      if (!boardRect) return null

      const cardClientX = boardRect.left + drag.boardX
      const cardClientY = boardRect.top + drag.boardY
      const curr = gameRef.current

      let bestTarget: DropTarget | null = null
      let bestArea = 0

      // Check 4 foundations (only for single cards)
      if (drag.cards.length === 1) {
        foundationRefs.current.forEach((el, index) => {
          if (!el) return
          const target: DropTarget = { zone: 'foundation', index }
          if (!canMoveCards(curr, drag.source, target)) return
          const area = rectIntersectionArea(
            cardClientX,
            cardClientY,
            CARD_WIDTH,
            CARD_HEIGHT,
            el.getBoundingClientRect(),
          )
          if (area > bestArea) {
            bestArea = area
            bestTarget = target
          }
        })
      }

      // Check 7 tableau columns
      tableauRefs.current.forEach((el, index) => {
        if (!el) return
        const target: DropTarget = { zone: 'tableau', index }
        if (!canMoveCards(curr, drag.source, target)) return
        const rect = el.getBoundingClientRect()
        // Expand drop zone vertically downward to cover the stacked column
        const expanded = new DOMRect(
          rect.left,
          rect.top,
          rect.width,
          Math.max(rect.height, boardRect.bottom - rect.top),
        )
        const area = rectIntersectionArea(
          cardClientX,
          cardClientY,
          CARD_WIDTH,
          CARD_HEIGHT,
          expanded,
        )
        if (area > bestArea) {
          bestArea = area
          bestTarget = target
        }
      })

      return bestTarget
    },
    [],
  )

  const handleCardPointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
    source: PileLocation,
  ) => {
    if (event.button !== 0 || game.won || autoCompleting) return
    const cards = getMovableCards(game, source)
    if (cards.length === 0) return

    event.stopPropagation()

    const cardRect = event.currentTarget.getBoundingClientRect()
    const boardRect = boardRef.current?.getBoundingClientRect()
    if (!boardRect) return

    const offsetX = event.clientX - cardRect.left
    const offsetY = event.clientY - cardRect.top

    const initial: ActiveDrag = {
      source,
      cards,
      startClientX: event.clientX,
      startClientY: event.clientY,
      offsetX,
      offsetY,
      boardX: cardRect.left - boardRect.left,
      boardY: cardRect.top - boardRect.top,
      dragging: false,
    }
    dragRef.current = initial

    const handlePointerMove = (moveEv: PointerEvent) => {
      const current = dragRef.current
      if (!current) return
      const dx = moveEv.clientX - current.startClientX
      const dy = moveEv.clientY - current.startClientY
      const bRect = boardRef.current?.getBoundingClientRect()
      if (!bRect) return

      const isDragging =
        current.dragging || Math.hypot(dx, dy) >= DRAG_THRESHOLD
      if (!isDragging) return

      const updated: ActiveDrag = {
        ...current,
        dragging: true,
        boardX: moveEv.clientX - bRect.left - current.offsetX,
        boardY: moveEv.clientY - bRect.top - current.offsetY,
      }
      dragRef.current = updated
      setActiveDrag(updated)
    }

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)

      const finished = dragRef.current
      dragRef.current = null
      setActiveDrag(null)

      if (!finished) return

      if (finished.dragging) {
        const dropTarget = resolveBestDropTarget(finished)
        if (dropTarget) {
          const next = moveCards(
            gameRef.current,
            finished.source,
            dropTarget,
            prefsRef.current.scoring,
          )
          if (next) {
            commitState(next, gameRef.current)
            return
          }
        }
        return
      }

      // Simple click/tap
      handleCardClickAfterTap(finished.source)
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
  }

  const handleCardContextMenu = (
    event: ReactMouseEvent<HTMLDivElement>,
    source: PileLocation,
  ) => {
    event.preventDefault()
    event.stopPropagation()
    handleAutoMoveFoundation(source)
  }

  const isHiddenByDrag = (zone: PileLocation['zone'], index?: number, cardIndex?: number) => {
    if (!activeDrag || !activeDrag.dragging) return false
    const src = activeDrag.source
    if (src.zone !== zone) return false
    if (zone === 'waste' && src.zone === 'waste') return true
    if (zone === 'foundation' && src.zone === 'foundation') return src.index === index
    if (zone === 'tableau' && src.zone === 'tableau') {
      return src.index === index && cardIndex !== undefined && cardIndex >= src.cardIndex
    }
    return false
  }

  const menus: readonly MenubarMenu[] = useMemo(
    () => [
      {
        id: 'game',
        label: t('solitaire.menu.game'),
        items: [
          {
            id: 'deal',
            label: t('solitaire.menu.deal'),
            shortcut: 'F2',
            onSelect: handleDealNew,
          },
          { type: 'divider' },
          {
            id: 'undo',
            label: t('solitaire.menu.undo'),
            shortcut: 'Ctrl+Z',
            disabled: undoStack.length === 0 || game.won,
            onSelect: handleUndo,
          },
          {
            id: 'deck',
            label: t('solitaire.menu.deck'),
            onSelect: () => setShowDeckDialog(true),
          },
          {
            id: 'options',
            label: t('solitaire.menu.options'),
            onSelect: () => setShowOptionsDialog(true),
          },
          { type: 'divider' },
          {
            id: 'exit',
            label: t('menu.exit'),
            onSelect: close,
          },
        ],
      },
      {
        id: 'help',
        label: t('menu.help'),
        items: [
          {
            id: 'help-topics',
            label: t('menu.helpTopics'),
            onSelect: () => openApp('help'),
          },
          { type: 'divider' },
          {
            id: 'about',
            label: t('solitaire.menu.about'),
            onSelect: () => setShowAbout(true),
          },
        ],
      },
    ],
    [close, game.won, handleDealNew, handleUndo, openApp, t, undoStack.length],
  )

  // Compute visible waste cards (up to 3 fanned in draw-3 mode)
  const visibleWaste = useMemo(() => {
    if (game.waste.length === 0) return []
    const count =
      prefs.drawCount === 3
        ? Math.min(Math.max(1, game.wasteVisibleCount), 3, game.waste.length)
        : 1
    return game.waste.slice(game.waste.length - count)
  }, [game.waste, game.wasteVisibleCount, prefs.drawCount])

  const showAutoCompleteBtn = !autoCompleting && canAutoComplete(game)

  const handleDismissVictory = useCallback(() => {
    setShowVictoryCascade(false)
    setShowDealAgain(true)
  }, [])

  return (
    <div className="w95-shell-app w95-sol-app">
      <Win95Menubar menus={menus} />

      <div
        ref={boardRef}
        className="w95-sol-board"
        onClick={() => setSelected(null)}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Top Row: Stock + Waste on left, 4 Foundations on right */}
        <div className="w95-sol-top-row">
          <div className="w95-sol-top-left">
            {/* Stock pile */}
            <div
              className="w95-sol-slot w95-sol-stock"
              onClick={(e) => {
                e.stopPropagation()
                handleStockClick()
              }}
              role="button"
              tabIndex={0}
              aria-label={t('solitaire.stock')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleStockClick()
                }
              }}
            >
              {game.stock.length > 0 ? (
                <div className="w95-sol-stock__stack">
                  {game.stock.length > 16 && (
                    <div className="w95-sol-stock__depth w95-sol-stock__depth--2" />
                  )}
                  {game.stock.length > 6 && (
                    <div className="w95-sol-stock__depth w95-sol-stock__depth--1" />
                  )}
                  <CardBackArt deckBack={prefs.deckBack} />
                </div>
              ) : (
                <div className="w95-sol-empty w95-sol-empty--stock">
                  <span className="w95-sol-recycle-ring" aria-hidden="true" />
                </div>
              )}
            </div>

            {/* Waste pile */}
            <div className="w95-sol-waste">
              {visibleWaste.map((card, idx) => {
                const isTop = idx === visibleWaste.length - 1
                const loc: PileLocation = { zone: 'waste' }
                const hidden = isTop && isHiddenByDrag('waste')
                return (
                  <div
                    key={card.id}
                    className={`w95-sol-card-wrap${isTop ? ' is-interactive' : ''}`}
                    style={{
                      left: `${idx * WASTE_FAN_OFFSET}px`,
                      zIndex: idx + 1,
                      visibility: hidden ? 'hidden' : 'visible',
                    }}
                    onPointerDown={isTop ? (e) => handleCardPointerDown(e, loc) : undefined}
                    onDoubleClick={
                      isTop
                        ? (e) => {
                            e.stopPropagation()
                            handleAutoMoveFoundation(loc)
                          }
                        : undefined
                    }
                    onContextMenu={isTop ? (e) => handleCardContextMenu(e, loc) : undefined}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <CardFaceArt
                      card={card}
                      selected={isTop && sameLocation(selected, loc)}
                    />
                  </div>
                )
              })}
            </div>
          </div>

          {/* 4 Foundations */}
          <div className="w95-sol-foundations">
            {game.foundations.map((pile, fIdx) => {
              const topCard = pile.length > 0 ? pile[pile.length - 1] : null
              const belowCard = pile.length > 1 ? pile[pile.length - 2] : null
              const hiddenTop = isHiddenByDrag('foundation', fIdx)
              const loc: PileLocation = { zone: 'foundation', index: fIdx }

              return (
                <div
                  key={fIdx}
                  ref={(el) => {
                    foundationRefs.current[fIdx] = el
                  }}
                  className="w95-sol-slot w95-sol-foundation"
                  onClick={(e) => {
                    e.stopPropagation()
                    if (selected) {
                      tryMoveSelectedTo({ zone: 'foundation', index: fIdx })
                    }
                  }}
                >
                  <div className="w95-sol-empty w95-sol-empty--foundation">
                    <span className="w95-sol-empty__ace" aria-hidden="true">
                      A
                    </span>
                  </div>

                  {belowCard && hiddenTop && (
                    <div className="w95-sol-card-wrap" style={{ zIndex: 1 }}>
                      <CardFaceArt card={belowCard} />
                    </div>
                  )}

                  {topCard && (
                    <div
                      className="w95-sol-card-wrap is-interactive"
                      style={{
                        zIndex: 2,
                        visibility: hiddenTop ? 'hidden' : 'visible',
                      }}
                      onPointerDown={(e) => handleCardPointerDown(e, loc)}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <CardFaceArt card={topCard} selected={sameLocation(selected, loc)} />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Bottom Row: 7 Tableau Columns */}
        <div className="w95-sol-tableau">
          {game.tableau.map((col, colIdx) => {
            let yOffset = 0
            return (
              <div
                key={colIdx}
                ref={(el) => {
                  tableauRefs.current[colIdx] = el
                }}
                className="w95-sol-column"
                onClick={(e) => {
                  e.stopPropagation()
                  if (selected) {
                    tryMoveSelectedTo({ zone: 'tableau', index: colIdx })
                  }
                }}
              >
                <div className="w95-sol-empty w95-sol-empty--tableau" />

                {col.map((card, cardIdx) => {
                  const topPx = yOffset
                  yOffset += card.faceUp ? FACE_UP_OFFSET : FACE_DOWN_OFFSET
                  const loc: PileLocation = {
                    zone: 'tableau',
                    index: colIdx,
                    cardIndex: cardIdx,
                  }
                  const isTop = cardIdx === col.length - 1
                  const hidden = isHiddenByDrag('tableau', colIdx, cardIdx)
                  const isSel =
                    selected?.zone === 'tableau' &&
                    selected.index === colIdx &&
                    cardIdx >= selected.cardIndex

                  return (
                    <div
                      key={card.id}
                      className={`w95-sol-card-wrap${card.faceUp ? ' is-interactive' : ''}`}
                      style={{
                        top: `${topPx}px`,
                        zIndex: cardIdx + 1,
                        visibility: hidden ? 'hidden' : 'visible',
                      }}
                      onPointerDown={
                        card.faceUp ? (e) => handleCardPointerDown(e, loc) : undefined
                      }
                      onDoubleClick={
                        card.faceUp && isTop
                          ? (e) => {
                              e.stopPropagation()
                              handleAutoMoveFoundation(loc)
                            }
                          : undefined
                      }
                      onContextMenu={
                        card.faceUp && isTop
                          ? (e) => handleCardContextMenu(e, loc)
                          : undefined
                      }
                      onClick={(e) => {
                        if (card.faceUp) e.stopPropagation()
                      }}
                    >
                      {card.faceUp ? (
                        <CardFaceArt card={card} selected={isSel} />
                      ) : (
                        <CardBackArt deckBack={prefs.deckBack} />
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>

        {/* Active Drag Overlay */}
        {activeDrag && activeDrag.dragging && (
          <div
            className="w95-sol-drag-layer"
            style={{
              left: `${activeDrag.boardX}px`,
              top: `${activeDrag.boardY}px`,
            }}
          >
            {activeDrag.cards.map((card, idx) => (
              <div
                key={card.id}
                className="w95-sol-card-wrap"
                style={{ top: `${idx * FACE_UP_OFFSET}px`, zIndex: idx + 1 }}
              >
                <CardFaceArt card={card} />
              </div>
            ))}
          </div>
        )}

        {/* Classic Victory Bouncing Cards Canvas */}
        {showVictoryCascade && (
          <SolitaireVictoryCanvas
            foundations={game.foundations}
            foundationRects={foundationOrigins}
            onDismiss={handleDismissVictory}
          />
        )}
      </div>

      {/* Status Bar */}
      {prefs.statusBar && (
        <div className="w95-sol-statusbar">
          <div className="w95-sol-status-left">
            {showAutoCompleteBtn && (
              <Win95Button
                className="w95-sol-autocomplete-btn"
                onClick={() => setAutoCompleting(true)}
              >
                {t('solitaire.autoComplete')}
              </Win95Button>
            )}
          </div>
          <div className="w95-sol-status-right">
            {prefs.scoring !== 'none' && (
              <span>
                {t('solitaire.score')}: {game.score}
              </span>
            )}
            {prefs.timed && (
              <span>
                {t('solitaire.time')}: {elapsed}
              </span>
            )}
          </div>
        </div>
      )}

      {showDeckDialog && (
        <DeckBackDialog
          currentDeck={prefs.deckBack}
          onSelect={(deckBack) => {
            const next = { ...prefs, deckBack }
            setPrefs(next)
            saveSolitairePrefs(next)
          }}
          onClose={() => setShowDeckDialog(false)}
        />
      )}

      {showOptionsDialog && (
        <SolitaireOptionsDialog
          prefs={prefs}
          onApply={(next, dealRequired) => {
            setPrefs(next)
            saveSolitairePrefs(next)
            if (dealRequired) {
              setGame(createNewGame())
              setUndoStack([])
              setSelected(null)
              setElapsed(0)
            }
          }}
          onClose={() => setShowOptionsDialog(false)}
        />
      )}

      {showDealAgain && (
        <Win95Dialog
          title={t('app.solitaire.title')}
          onClose={() => setShowDealAgain(false)}
          dialogClassName="w95-sol-deal-dialog"
        >
          <div className="w95-sol-deal-body">
            <p>
              {t('solitaire.victorySummary', {
                score: game.score,
                time: elapsed,
              })}
            </p>
            <p>{t('solitaire.dealAgain')}</p>
            <div className="w95-sol-dialog-actions">
              <Win95Button className="w95-btn--default" onClick={handleDealNew}>
                {t('common.yes')}
              </Win95Button>
              <Win95Button onClick={() => setShowDealAgain(false)}>
                {t('common.no')}
              </Win95Button>
            </div>
          </div>
        </Win95Dialog>
      )}

      {showAbout && (
        <Win95Alert
          type="info"
          title={t('solitaire.about.title')}
          message={t('solitaire.about.message')}
          onClose={() => setShowAbout(false)}
        />
      )}
    </div>
  )
}
