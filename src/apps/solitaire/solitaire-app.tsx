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
import type { AppWindowProps } from '../types'
import { CardBackArt, CardFaceArt, EmptySlotArt } from './card-art'
import { CARD_HEIGHT, CARD_WIDTH } from './card-canvas'
import {
  DeckBackDialog,
  SolitaireNewRecordDialog,
  SolitaireOptionsDialog,
  SolitaireRankingsDialog,
} from './dialogs'
import {
  canAutoComplete,
  canMoveCards,
  canRecycleStock,
  computeTimeBonus,
  createNewGame,
  drawFromStock,
  formatSolitaireScore,
  getMovableCards,
  loadSolitairePrefs,
  moveCards,
  saveSolitairePrefs,
  stepAnyFoundationMove,
  stepAutoComplete,
  tryAutoMoveToFoundation,
  type Card,
  type DropTarget,
  type PileLocation,
  type SolitairePrefs,
  type SolitaireState,
} from './engine'
import {
  addSolitaireRecord,
  getSolitaireRecords,
  previewSolitaireRank,
  resetSolitaireRecords,
  useSolitaireRecords,
  type SolitaireRecordCandidate,
} from './records'
import {
  playCardFlip,
  playCardPlace,
  playCardShuffle,
  playFoundationPlace,
  playVictoryFanfare,
} from './solitaire-sounds'
import { SolitaireVictoryCanvas } from './victory-canvas'

const BASE_FACE_DOWN_OFFSET = 4
const BASE_FACE_UP_OFFSET = 18
const WASTE_FAN_X = 14
const WASTE_FAN_Y = 1
const DRAG_THRESHOLD = 4
const DOUBLE_CLICK_MS = 340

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
  hoveredTarget: DropTarget | null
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

function sameDropTarget(a: DropTarget | null, b: DropTarget | null): boolean {
  if (!a || !b) return a === b
  return a.zone === b.zone && a.index === b.index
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

/**
 * Computes vertical offsets for a tableau column so stacked cards NEVER clip
 * below the visible board bottom, preserving authentic Win95 compact spacing.
 */
function computeColumnOffsets(
  col: readonly Card[],
  availableHeight: number,
): { faceDown: number; faceUp: number } {
  if (col.length <= 1) {
    return { faceDown: BASE_FACE_DOWN_OFFSET, faceUp: BASE_FACE_UP_OFFSET }
  }

  let downSteps = 0
  let upSteps = 0
  for (let i = 0; i < col.length - 1; i++) {
    if (col[i].faceUp) upSteps++
    else downSteps++
  }

  const maxStackTop = Math.max(40, availableHeight - CARD_HEIGHT)
  const idealTop = downSteps * BASE_FACE_DOWN_OFFSET + upSteps * BASE_FACE_UP_OFFSET
  if (idealTop <= maxStackTop) {
    return { faceDown: BASE_FACE_DOWN_OFFSET, faceUp: BASE_FACE_UP_OFFSET }
  }

  let faceDown = BASE_FACE_DOWN_OFFSET
  let faceUp =
    upSteps > 0
      ? Math.floor((maxStackTop - downSteps * faceDown) / upSteps)
      : BASE_FACE_UP_OFFSET

  if (faceUp < 12 && downSteps > 0) {
    faceDown = 3
    faceUp =
      upSteps > 0
        ? Math.floor((maxStackTop - downSteps * faceDown) / upSteps)
        : BASE_FACE_UP_OFFSET
  }

  return {
    faceDown: Math.max(2, faceDown),
    faceUp: Math.max(10, Math.min(BASE_FACE_UP_OFFSET, faceUp)),
  }
}

export function SolitaireApp({ close, openApp }: AppWindowProps) {
  const { t } = useI18n()
  const [prefs, setPrefs] = useState<SolitairePrefs>(loadSolitairePrefs)
  const [game, setGame] = useState<SolitaireState>(() =>
    createNewGame(loadSolitairePrefs().scoring, 0),
  )
  const [undoStack, setUndoStack] = useState<SolitaireState[]>([])
  const [selected, setSelected] = useState<PileLocation | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [autoCompleting, setAutoCompleting] = useState(false)
  const [showVictoryCascade, setShowVictoryCascade] = useState(false)
  const [showDealAgain, setShowDealAgain] = useState(false)
  const [boardHeight, setBoardHeight] = useState(410)

  const [showDeckDialog, setShowDeckDialog] = useState(false)
  const [showOptionsDialog, setShowOptionsDialog] = useState(false)
  const [showRankings, setShowRankings] = useState(false)
  const [highlightRecordId, setHighlightRecordId] = useState<string | null>(null)
  const [pendingRecord, setPendingRecord] = useState<{
    candidate: SolitaireRecordCandidate
    rank: number
    timeBonus: number
  } | null>(null)
  const [showAbout, setShowAbout] = useState(false)

  const rankingStore = useSolitaireRecords()
  const pendingVictoryRecordRef = useRef<{
    candidate: SolitaireRecordCandidate
    rank: number
    timeBonus: number
  } | null>(null)
  const dealAgainAfterRankingsRef = useRef(false)

  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null)
  const dragRef = useRef<ActiveDrag | null>(null)
  const lastTapRef = useRef<{ loc: PileLocation; time: number } | null>(null)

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
  const elapsedRef = useRef(elapsed)

  useEffect(() => {
    gameRef.current = game
  }, [game])

  useEffect(() => {
    prefsRef.current = prefs
  }, [prefs])

  useEffect(() => {
    elapsedRef.current = elapsed
  }, [elapsed])

  // Observe board height for dynamic tableau spacing (prevents bottom clipping)
  useEffect(() => {
    const el = boardRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const update = () => {
      if (el.clientHeight > 0) setBoardHeight(el.clientHeight)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const [foundationOrigins, setFoundationOrigins] = useState<Array<{ x: number; y: number }>>([])

  const commitState = useCallback(
    (
      next: SolitaireState,
      prev: SolitaireState,
      soundKind: 'flip' | 'place' | 'foundation' = 'place',
      foundationRank = 1,
    ) => {
      let finalState = next
      if (next.won && !prev.won) {
        const bonus = computeTimeBonus(
          elapsedRef.current,
          prefsRef.current.scoring,
          prefsRef.current.timed,
        )
        finalState = {
          ...next,
          score: next.score + bonus,
          timeBonus: bonus,
        }
      }

      setUndoStack((stack) => [...stack.slice(-49), prev])
      setGame(finalState)
      setSelected(null)

      if (finalState.won && !prev.won) {
        setAutoCompleting(false)
        playVictoryFanfare()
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
        const candidate: SolitaireRecordCandidate = {
          score: finalState.score,
          scoring: prefsRef.current.scoring,
          drawCount: prefsRef.current.drawCount,
          seconds: prefsRef.current.timed ? elapsedRef.current : null,
          moves: finalState.moves,
        }
        const rank = previewSolitaireRank(getSolitaireRecords(), candidate)
        pendingVictoryRecordRef.current =
          rank !== null ? { candidate, rank, timeBonus: finalState.timeBonus } : null
      } else if (soundKind === 'foundation') {
        playFoundationPlace(foundationRank)
      } else if (soundKind === 'flip') {
        playCardFlip()
      } else {
        playCardPlace()
      }
    },
    [],
  )

  const handleDealNew = useCallback((overridePrefs?: SolitairePrefs, resetCarryover = false) => {
    const activePrefs = overridePrefs ?? prefsRef.current
    const carryover =
      !resetCarryover && activePrefs.scoring === 'vegas' && activePrefs.cumulativeVegas
        ? gameRef.current.score
        : 0
    setGame(createNewGame(activePrefs.scoring, carryover))
    setUndoStack([])
    setSelected(null)
    setElapsed(0)
    setAutoCompleting(false)
    setShowVictoryCascade(false)
    setShowDealAgain(false)
    setPendingRecord(null)
    pendingVictoryRecordRef.current = null
    dealAgainAfterRankingsRef.current = false
    playCardShuffle()
  }, [])

  const handleUndo = useCallback(() => {
    setAutoCompleting(false)
    setUndoStack((stack) => {
      if (stack.length === 0) return stack
      const prev = stack[stack.length - 1]
      setGame(prev)
      setSelected(null)
      playCardFlip()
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
      const rank = next.foundations.reduce((highest, pile, idx) => {
        if (pile.length > curr.foundations[idx].length) {
          return pile[pile.length - 1].rank
        }
        return highest
      }, 1)
      commitState(next, curr, 'foundation', rank)
    }, 65)
    return () => window.clearTimeout(id)
  }, [autoCompleting, game, commitState])

  // Keyboard shortcuts (F2 new game, Ctrl+Z undo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        showDeckDialog ||
        showOptionsDialog ||
        showRankings ||
        Boolean(pendingRecord) ||
        showAbout ||
        showDealAgain
      ) {
        return
      }
      if (e.key === 'F2') {
        e.preventDefault()
        handleDealNew()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        handleUndo()
      } else if (e.key === 'Escape') {
        setSelected(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    handleDealNew,
    handleUndo,
    pendingRecord,
    showAbout,
    showDealAgain,
    showDeckDialog,
    showOptionsDialog,
    showRankings,
  ])

  const handleStockClick = () => {
    if (game.won || autoCompleting) return
    const next = drawFromStock(game, prefs.drawCount, prefs.scoring)
    if (next !== game) {
      commitState(next, game, 'flip')
    }
  }

  const handleAutoMoveFoundation = useCallback(
    (source: PileLocation): boolean => {
      if (gameRef.current.won || autoCompleting) return false
      const cards = getMovableCards(gameRef.current, source)
      const next = tryAutoMoveToFoundation(
        gameRef.current,
        source,
        prefsRef.current.scoring,
      )
      if (next) {
        commitState(next, gameRef.current, 'foundation', cards[0]?.rank ?? 1)
        return true
      }
      return false
    },
    [autoCompleting, commitState],
  )

  const handleBoardRightClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    event.preventDefault()
    if (gameRef.current.won || autoCompleting) return
    const curr = gameRef.current
    const next = stepAnyFoundationMove(curr, prefsRef.current.scoring)
    if (next) {
      const rank = next.foundations.reduce((r, pile, idx) => {
        if (pile.length > curr.foundations[idx].length) return pile[pile.length - 1].rank
        return r
      }, 1)
      commitState(next, curr, 'foundation', rank)
    }
  }

  const tryMoveSelectedTo = useCallback(
    (target: DropTarget): boolean => {
      if (!selected) return false
      const cards = getMovableCards(gameRef.current, selected)
      const next = moveCards(gameRef.current, selected, target, prefsRef.current.scoring)
      if (next) {
        commitState(
          next,
          gameRef.current,
          target.zone === 'foundation' ? 'foundation' : 'place',
          cards[0]?.rank ?? 1,
        )
        return true
      }
      return false
    },
    [selected, commitState],
  )

  const handleCardClickAfterTap = useCallback(
    (source: PileLocation) => {
      const now = Date.now()
      const last = lastTapRef.current
      if (last && sameLocation(last.loc, source) && now - last.time <= DOUBLE_CLICK_MS) {
        lastTapRef.current = null
        setSelected(null)
        handleAutoMoveFoundation(source)
        return
      }
      lastTapRef.current = { loc: source, time: now }

      if (selected) {
        if (sameLocation(selected, source)) {
          setSelected(null)
          return
        }
        if (source.zone === 'tableau') {
          if (tryMoveSelectedTo({ zone: 'tableau', index: source.index })) return
        } else if (source.zone === 'foundation') {
          if (tryMoveSelectedTo({ zone: 'foundation', index: source.index })) return
        }
      }
      setSelected(source)
    },
    [handleAutoMoveFoundation, selected, tryMoveSelectedTo],
  )

  const resolveBestDropTarget = useCallback((drag: ActiveDrag): DropTarget | null => {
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
  }, [])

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
      hoveredTarget: null,
    }
    dragRef.current = initial

    const handlePointerMove = (moveEv: PointerEvent) => {
      const current = dragRef.current
      if (!current) return
      const dx = moveEv.clientX - current.startClientX
      const dy = moveEv.clientY - current.startClientY
      const bRect = boardRef.current?.getBoundingClientRect()
      if (!bRect) return

      const isDragging = current.dragging || Math.hypot(dx, dy) >= DRAG_THRESHOLD
      if (!isDragging) return

      const nextPos: ActiveDrag = {
        ...current,
        dragging: true,
        boardX: moveEv.clientX - bRect.left - current.offsetX,
        boardY: moveEv.clientY - bRect.top - current.offsetY,
      }
      nextPos.hoveredTarget = resolveBestDropTarget(nextPos)
      dragRef.current = nextPos
      setActiveDrag(nextPos)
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
            commitState(
              next,
              gameRef.current,
              dropTarget.zone === 'foundation' ? 'foundation' : 'place',
              finished.cards[0]?.rank ?? 1,
            )
            return
          }
        }
        return
      }

      // Simple click / double-click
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
    // In authentic Win95 Outline Dragging mode, original cards remain in place until drop!
    if (!activeDrag || !activeDrag.dragging || prefs.outlineDragging) return false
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
            onSelect: () => handleDealNew(),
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
            id: 'rankings',
            label: t('solitaire.menu.rankings'),
            onSelect: () => {
              dealAgainAfterRankingsRef.current = false
              setHighlightRecordId(null)
              setShowRankings(true)
            },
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
  const stockCanRecycle = canRecycleStock(game, prefs.scoring, prefs.drawCount)
  const stockLayers = game.stock.length > 20 ? 2 : game.stock.length > 10 ? 1 : 0
  const wasteLayers =
    game.waste.length > 18 ? 2 : game.waste.length > 8 ? 1 : 0

  const availableTableauHeight = Math.max(180, boardHeight - CARD_HEIGHT - 36)

  const handleDismissVictory = useCallback(() => {
    setShowVictoryCascade(false)
    const pending = pendingVictoryRecordRef.current
    pendingVictoryRecordRef.current = null
    if (pending) {
      setPendingRecord(pending)
    } else {
      setShowDealAgain(true)
    }
  }, [])

  const handleSubmitRecord = (name: string) => {
    if (!pendingRecord) return
    const { entry } = addSolitaireRecord(pendingRecord.candidate, name)
    setPendingRecord(null)
    setHighlightRecordId(entry.id)
    dealAgainAfterRankingsRef.current = true
    setShowRankings(true)
  }

  const handleSkipRecord = () => {
    setPendingRecord(null)
    setShowDealAgain(true)
  }

  const handleCloseRankings = () => {
    setShowRankings(false)
    setHighlightRecordId(null)
    if (dealAgainAfterRankingsRef.current) {
      dealAgainAfterRankingsRef.current = false
      setShowDealAgain(true)
    }
  }

  const isDraggingCards = Boolean(activeDrag?.dragging)
  const hoveredTarget = activeDrag?.dragging ? activeDrag.hoveredTarget : null

  return (
    <div className="w95-shell-app w95-sol-app">
      <Win95Menubar menus={menus} />

      <div
        ref={boardRef}
        className={`w95-sol-board${isDraggingCards ? ' is-dragging' : ''}`}
        onClick={() => setSelected(null)}
        onContextMenu={handleBoardRightClick}
      >
        {/* Top Row: 7-column Win95 Grid (Stock | Waste | Spacer | 4 Foundations) */}
        <div className="w95-sol-grid w95-sol-top-row">
          {/* Col 1: Stock pile */}
          <div
            className={`w95-sol-slot w95-sol-stock${!stockCanRecycle && game.stock.length === 0 ? ' is-exhausted' : ''}`}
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
              <div className="w95-sol-pile-stack">
                {stockLayers >= 2 && (
                  <div className="w95-sol-stack-layer w95-sol-stack-layer--2" />
                )}
                {stockLayers >= 1 && (
                  <div className="w95-sol-stack-layer w95-sol-stack-layer--1" />
                )}
                <div
                  className="w95-sol-stack-top"
                  style={{
                    transform: `translate(${stockLayers * 2}px, ${stockLayers}px)`,
                  }}
                >
                  <CardBackArt deckBack={prefs.deckBack} />
                </div>
              </div>
            ) : (
              <EmptySlotArt kind={stockCanRecycle ? 'stock-recycle' : 'stock-empty'} />
            )}
          </div>

          {/* Col 2: Waste pile (fanned rightwards in Draw-3) */}
          <div className="w95-sol-slot w95-sol-waste">
            {wasteLayers >= 2 && (
              <div className="w95-sol-stack-layer w95-sol-stack-layer--2" />
            )}
            {wasteLayers >= 1 && (
              <div className="w95-sol-stack-layer w95-sol-stack-layer--1" />
            )}
            {visibleWaste.map((card, idx) => {
              const isTop = idx === visibleWaste.length - 1
              const loc: PileLocation = { zone: 'waste' }
              const hidden = isTop && isHiddenByDrag('waste')
              return (
                <div
                  key={card.id}
                  className={`w95-sol-card-wrap${isTop ? ' is-interactive' : ''}`}
                  style={{
                    left: `${wasteLayers * 2 + idx * WASTE_FAN_X}px`,
                    top: `${wasteLayers + idx * WASTE_FAN_Y}px`,
                    zIndex: idx + 2,
                    visibility: hidden ? 'hidden' : 'visible',
                  }}
                  onPointerDown={isTop ? (e) => handleCardPointerDown(e, loc) : undefined}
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

          {/* Col 3: Authentic empty spacer */}
          <div className="w95-sol-spacer" aria-hidden="true" />

          {/* Col 4..7: 4 Foundations */}
          {game.foundations.map((pile, fIdx) => {
            const topCard = pile.length > 0 ? pile[pile.length - 1] : null
            const belowCard = pile.length > 1 ? pile[pile.length - 2] : null
            const hiddenTop = isHiddenByDrag('foundation', fIdx)
            const loc: PileLocation = { zone: 'foundation', index: fIdx }
            const isDropHover = sameDropTarget(hoveredTarget, {
              zone: 'foundation',
              index: fIdx,
            })

            return (
              <div
                key={fIdx}
                ref={(el) => {
                  foundationRefs.current[fIdx] = el
                }}
                className={`w95-sol-slot w95-sol-foundation${isDropHover ? ' is-drop-target' : ''}`}
                onClick={(e) => {
                  e.stopPropagation()
                  if (selected) {
                    tryMoveSelectedTo({ zone: 'foundation', index: fIdx })
                  }
                }}
              >
                <EmptySlotArt kind="foundation" />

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

        {/* Bottom Row: 7 Tableau Columns (exact pixel alignment with top row) */}
        <div className="w95-sol-grid w95-sol-tableau">
          {game.tableau.map((col, colIdx) => {
            const { faceDown, faceUp } = computeColumnOffsets(col, availableTableauHeight)
            const isDropHover = sameDropTarget(hoveredTarget, {
              zone: 'tableau',
              index: colIdx,
            })
            let yOffset = 0

            return (
              <div
                key={colIdx}
                ref={(el) => {
                  tableauRefs.current[colIdx] = el
                }}
                className={`w95-sol-column${isDropHover && col.length === 0 ? ' is-drop-target' : ''}`}
                onClick={(e) => {
                  e.stopPropagation()
                  if (selected) {
                    tryMoveSelectedTo({ zone: 'tableau', index: colIdx })
                  }
                }}
              >
                <EmptySlotArt kind="tableau" />

                {col.map((card, cardIdx) => {
                  const topPx = yOffset
                  yOffset += card.faceUp ? faceUp : faceDown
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
                      className={`w95-sol-card-wrap${card.faceUp ? ' is-interactive' : ''}${isDropHover && isTop ? ' is-drop-target' : ''}`}
                      style={{
                        top: `${topPx}px`,
                        zIndex: cardIdx + 1,
                        visibility: hidden ? 'hidden' : 'visible',
                      }}
                      onPointerDown={
                        card.faceUp ? (e) => handleCardPointerDown(e, loc) : undefined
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

        {/* Active Drag Overlay (Solid Cards or Authentic Win95 Outline Dragging) */}
        {activeDrag && activeDrag.dragging && (
          <div
            className="w95-sol-drag-layer"
            style={{
              left: `${Math.round(activeDrag.boardX)}px`,
              top: `${Math.round(activeDrag.boardY)}px`,
            }}
          >
            {prefs.outlineDragging ? (
              <div
                className="w95-sol-drag-outline"
                style={{
                  width: `${CARD_WIDTH}px`,
                  height: `${CARD_HEIGHT + (activeDrag.cards.length - 1) * BASE_FACE_UP_OFFSET}px`,
                }}
              />
            ) : (
              activeDrag.cards.map((card, idx) => (
                <div
                  key={card.id}
                  className="w95-sol-card-wrap"
                  style={{ top: `${idx * BASE_FACE_UP_OFFSET}px`, zIndex: idx + 1 }}
                >
                  <CardFaceArt card={card} />
                </div>
              ))
            )}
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

      {/* Authentic Win95 Status Bar */}
      {prefs.statusBar && (
        <div className="w95-sol-statusbar">
          <div className="w95-sol-status-left">
            {showVictoryCascade ? (
              <span className="w95-sol-status-hint">
                {t('solitaire.victoryTitle')} - {t('solitaire.victoryHint')}
              </span>
            ) : (
              showAutoCompleteBtn && (
                <Win95Button
                  className="w95-sol-autocomplete-btn"
                  onClick={() => setAutoCompleting(true)}
                >
                  {t('solitaire.autoComplete')}
                </Win95Button>
              )
            )}
          </div>
          <div className="w95-sol-status-right">
            {prefs.scoring !== 'none' && (
              <span
                className={
                  prefs.scoring === 'vegas' && game.score < 0
                    ? 'w95-sol-score--neg'
                    : undefined
                }
              >
                {t('solitaire.score')}: {formatSolitaireScore(game.score, prefs.scoring)}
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
              handleDealNew(next, true)
            }
          }}
          onClose={() => setShowOptionsDialog(false)}
        />
      )}

      {pendingRecord && (
        <SolitaireNewRecordDialog
          candidate={pendingRecord.candidate}
          rank={pendingRecord.rank}
          timeBonus={pendingRecord.timeBonus}
          defaultName={rankingStore.lastPlayerName}
          onSubmit={handleSubmitRecord}
          onSkip={handleSkipRecord}
        />
      )}

      {showRankings && (
        <SolitaireRankingsDialog
          store={rankingStore}
          initialDrawCount={prefs.drawCount}
          highlightId={highlightRecordId}
          onReset={(mode) => {
            resetSolitaireRecords(mode)
            setHighlightRecordId(null)
          }}
          onClose={handleCloseRankings}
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
                score: formatSolitaireScore(game.score, prefs.scoring),
                time: elapsed,
              })}
            </p>
            {game.timeBonus > 0 && (
              <p>
                {t('solitaire.victoryBonus', { bonus: game.timeBonus })}
              </p>
            )}
            <p>{t('solitaire.dealAgain')}</p>
            <div className="w95-sol-dialog-actions">
              <Win95Button className="w95-btn--default" onClick={() => handleDealNew()}>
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
