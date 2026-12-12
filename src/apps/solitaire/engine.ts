export type Suit = 'spades' | 'hearts' | 'clubs' | 'diamonds'
export type CardColor = 'black' | 'red'
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13

export type Card = {
  id: string
  suit: Suit
  rank: Rank
  faceUp: boolean
}

export type DeckBackId =
  | 'crosshatch'
  | 'red-weave'
  | 'vine'
  | 'robot'
  | 'roses'
  | 'acorn'
  | 'fish1'
  | 'fish2'
  | 'shell'
  | 'castle'
  | 'beach'
  | 'hand'

export type ScoringMode = 'standard' | 'vegas' | 'none'

export type SolitairePrefs = {
  drawCount: 1 | 3
  scoring: ScoringMode
  timed: boolean
  statusBar: boolean
  outlineDragging: boolean
  cumulativeVegas: boolean
  deckBack: DeckBackId
}

export type SolitaireState = {
  stock: Card[]
  waste: Card[]
  wasteVisibleCount: number
  foundations: [Card[], Card[], Card[], Card[]]
  tableau: [Card[], Card[], Card[], Card[], Card[], Card[], Card[]]
  score: number
  moves: number
  recycleCount: number
  won: boolean
  timeBonus: number
}

export type PileLocation =
  | { zone: 'waste' }
  | { zone: 'foundation'; index: number }
  | { zone: 'tableau'; index: number; cardIndex: number }

export type DropTarget =
  | { zone: 'foundation'; index: number }
  | { zone: 'tableau'; index: number }

export const SUITS: readonly Suit[] = ['spades', 'hearts', 'clubs', 'diamonds']
export const RANKS: readonly Rank[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]

/** 12 authentic Windows 95 cards.dll deck backs (IDs 54..65 in exact 6×2 order). */
export const DECK_BACKS: readonly DeckBackId[] = [
  'crosshatch',
  'red-weave',
  'robot',
  'roses',
  'acorn',
  'vine',
  'fish1',
  'fish2',
  'shell',
  'castle',
  'beach',
  'hand',
]

export const DEFAULT_SOLITAIRE_PREFS: SolitairePrefs = {
  drawCount: 1,
  scoring: 'standard',
  timed: true,
  statusBar: true,
  outlineDragging: false,
  cumulativeVegas: false,
  deckBack: 'crosshatch',
}

const PREFS_STORAGE_KEY = 'w95.solitaire.prefs.v1'

export function loadSolitairePrefs(): SolitairePrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY)
    if (!raw) return DEFAULT_SOLITAIRE_PREFS
    const parsed = JSON.parse(raw) as Partial<SolitairePrefs>
    const deckBack = DECK_BACKS.includes(parsed.deckBack as DeckBackId)
      ? (parsed.deckBack as DeckBackId)
      : DEFAULT_SOLITAIRE_PREFS.deckBack
    const scoring: ScoringMode =
      parsed.scoring === 'none' || parsed.scoring === 'vegas' ? parsed.scoring : 'standard'
    return {
      drawCount: parsed.drawCount === 3 ? 3 : 1,
      scoring,
      timed: typeof parsed.timed === 'boolean' ? parsed.timed : true,
      statusBar: typeof parsed.statusBar === 'boolean' ? parsed.statusBar : true,
      outlineDragging:
        typeof parsed.outlineDragging === 'boolean' ? parsed.outlineDragging : false,
      cumulativeVegas:
        typeof parsed.cumulativeVegas === 'boolean' ? parsed.cumulativeVegas : false,
      deckBack,
    }
  } catch {
    return DEFAULT_SOLITAIRE_PREFS
  }
}

export function saveSolitairePrefs(prefs: SolitairePrefs): void {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // ignore storage quota errors
  }
}

export function getSuitColor(suit: Suit): CardColor {
  return suit === 'hearts' || suit === 'diamonds' ? 'red' : 'black'
}

export function getRankLabel(rank: Rank): string {
  switch (rank) {
    case 1:
      return 'A'
    case 11:
      return 'J'
    case 12:
      return 'Q'
    case 13:
      return 'K'
    default:
      return String(rank)
  }
}

function createShuffledDeck(): Card[] {
  const deck: Card[] = []
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${suit}-${rank}`,
        suit,
        rank,
        faceUp: false,
      })
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = deck[i]
    deck[i] = deck[j]
    deck[j] = tmp
  }
  return deck
}

export function createNewGame(
  scoring: ScoringMode = 'standard',
  vegasCarryover = 0,
): SolitaireState {
  const deck = createShuffledDeck()
  const tableau: SolitaireState['tableau'] = [[], [], [], [], [], [], []]

  let cursor = 0
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const card = deck[cursor++]
      tableau[col].push({ ...card, faceUp: row === col })
    }
  }

  const stock = deck.slice(cursor).map((c) => ({ ...c, faceUp: false }))
  const initialScore = scoring === 'vegas' ? vegasCarryover - 52 : 0

  return {
    stock,
    waste: [],
    wasteVisibleCount: 0,
    foundations: [[], [], [], []],
    tableau,
    score: initialScore,
    moves: 0,
    recycleCount: 0,
    won: false,
    timeBonus: 0,
  }
}

/** Max stock recycles allowed. Vegas: 0 recycles (1 pass) in Draw-1, 2 recycles (3 passes) in Draw-3. */
export function getMaxRecycles(scoring: ScoringMode, drawCount: 1 | 3): number {
  if (scoring !== 'vegas') return Infinity
  return drawCount === 1 ? 0 : 2
}

export function canRecycleStock(
  state: SolitaireState,
  scoring: ScoringMode,
  drawCount: 1 | 3,
): boolean {
  if (state.stock.length > 0) return true
  if (state.waste.length === 0) return false
  return state.recycleCount < getMaxRecycles(scoring, drawCount)
}

/** Authentic Win95 timed victory bonus: floor(700000 / elapsedSeconds) when elapsed >= 30s. */
export function computeTimeBonus(
  elapsedSeconds: number,
  scoring: ScoringMode,
  timed: boolean,
): number {
  if (!timed || scoring !== 'standard') return 0
  if (elapsedSeconds < 30) return 0
  return Math.floor(700000 / elapsedSeconds)
}

export function canPlaceOnFoundation(card: Card, pile: readonly Card[]): boolean {
  if (pile.length === 0) {
    return card.rank === 1
  }
  const top = pile[pile.length - 1]
  return top.suit === card.suit && card.rank === top.rank + 1
}

export function canPlaceOnTableau(card: Card, pile: readonly Card[]): boolean {
  if (pile.length === 0) {
    return card.rank === 13
  }
  const top = pile[pile.length - 1]
  if (!top.faceUp) return false
  return getSuitColor(top.suit) !== getSuitColor(card.suit) && card.rank === top.rank - 1
}

function applyScore(score: number, delta: number, scoring: ScoringMode): number {
  if (scoring === 'none') return 0
  if (scoring === 'vegas') return score + delta
  return Math.max(0, score + delta)
}

function checkWon(foundations: SolitaireState['foundations']): boolean {
  return foundations.every((pile) => pile.length === 13)
}

export function drawFromStock(
  state: SolitaireState,
  drawCount: 1 | 3,
  scoring: ScoringMode,
): SolitaireState {
  if (state.won) return state

  // Draw cards from stock to waste
  if (state.stock.length > 0) {
    const count = Math.min(drawCount, state.stock.length)
    const drawn = state.stock
      .slice(state.stock.length - count)
      .reverse()
      .map((c) => ({
        ...c,
        faceUp: true,
      }))
    const nextStock = state.stock.slice(0, state.stock.length - count)
    return {
      ...state,
      stock: nextStock,
      waste: [...state.waste, ...drawn],
      wasteVisibleCount: drawCount === 3 ? count : 1,
      moves: state.moves + 1,
    }
  }

  // Recycle waste back into stock
  if (!canRecycleStock(state, scoring, drawCount)) return state

  const nextRecycle = state.recycleCount + 1
  let penalty = 0
  if (scoring === 'standard') {
    if (drawCount === 1) {
      penalty = 100
    } else if (nextRecycle >= 4) {
      penalty = 20
    }
  }

  const nextStock = [...state.waste].reverse().map((c) => ({ ...c, faceUp: false }))
  return {
    ...state,
    stock: nextStock,
    waste: [],
    wasteVisibleCount: 0,
    recycleCount: nextRecycle,
    score: applyScore(state.score, -penalty, scoring),
    moves: state.moves + 1,
  }
}

export function getMovableCards(state: SolitaireState, source: PileLocation): Card[] {
  if (source.zone === 'waste') {
    if (state.waste.length === 0) return []
    return [state.waste[state.waste.length - 1]]
  }
  if (source.zone === 'foundation') {
    const pile = state.foundations[source.index]
    if (!pile || pile.length === 0) return []
    return [pile[pile.length - 1]]
  }
  const col = state.tableau[source.index]
  if (!col || source.cardIndex < 0 || source.cardIndex >= col.length) return []
  if (!col[source.cardIndex].faceUp) return []
  return col.slice(source.cardIndex)
}

export function canMoveCards(
  state: SolitaireState,
  source: PileLocation,
  target: DropTarget,
): boolean {
  const cards = getMovableCards(state, source)
  if (cards.length === 0) return false

  if (target.zone === 'foundation') {
    if (cards.length !== 1) return false
    if (source.zone === 'foundation' && source.index === target.index) return false
    return canPlaceOnFoundation(cards[0], state.foundations[target.index])
  }

  if (source.zone === 'tableau' && source.index === target.index) return false
  return canPlaceOnTableau(cards[0], state.tableau[target.index])
}

export function moveCards(
  state: SolitaireState,
  source: PileLocation,
  target: DropTarget,
  scoring: ScoringMode,
): SolitaireState | null {
  if (!canMoveCards(state, source, target)) return null

  const cards = getMovableCards(state, source)
  let nextWaste = state.waste
  let nextWasteVisible = state.wasteVisibleCount
  const nextFoundations: SolitaireState['foundations'] = [
    [...state.foundations[0]],
    [...state.foundations[1]],
    [...state.foundations[2]],
    [...state.foundations[3]],
  ]
  const nextTableau: SolitaireState['tableau'] = [
    [...state.tableau[0]],
    [...state.tableau[1]],
    [...state.tableau[2]],
    [...state.tableau[3]],
    [...state.tableau[4]],
    [...state.tableau[5]],
    [...state.tableau[6]],
  ]

  let deltaScore = 0

  // Remove from source
  if (source.zone === 'waste') {
    nextWaste = state.waste.slice(0, -1)
    nextWasteVisible = Math.max(1, nextWasteVisible - 1)
    if (nextWaste.length === 0) nextWasteVisible = 0
  } else if (source.zone === 'foundation') {
    nextFoundations[source.index] = nextFoundations[source.index].slice(0, -1)
  } else {
    const remaining = nextTableau[source.index].slice(0, source.cardIndex)
    if (remaining.length > 0 && !remaining[remaining.length - 1].faceUp) {
      remaining[remaining.length - 1] = {
        ...remaining[remaining.length - 1],
        faceUp: true,
      }
      if (scoring === 'standard') {
        deltaScore += 5
      }
    }
    nextTableau[source.index] = remaining
  }

  // Add to target & score
  if (target.zone === 'foundation') {
    nextFoundations[target.index] = [...nextFoundations[target.index], cards[0]]
    if (source.zone === 'waste' || source.zone === 'tableau') {
      deltaScore += scoring === 'vegas' ? 5 : 10
    }
  } else {
    nextTableau[target.index] = [...nextTableau[target.index], ...cards]
    if (source.zone === 'waste' && scoring === 'standard') {
      deltaScore += 5
    } else if (source.zone === 'foundation') {
      deltaScore -= scoring === 'vegas' ? 5 : 15
    }
  }

  const won = checkWon(nextFoundations)

  return {
    ...state,
    waste: nextWaste,
    wasteVisibleCount: nextWasteVisible,
    foundations: nextFoundations,
    tableau: nextTableau,
    score: applyScore(state.score, deltaScore, scoring),
    moves: state.moves + 1,
    won,
  }
}

export function tryAutoMoveToFoundation(
  state: SolitaireState,
  source: PileLocation,
  scoring: ScoringMode,
): SolitaireState | null {
  const cards = getMovableCards(state, source)
  if (cards.length !== 1) return null
  if (source.zone === 'foundation') return null

  const card = cards[0]
  for (let i = 0; i < 4; i++) {
    if (canPlaceOnFoundation(card, state.foundations[i])) {
      return moveCards(state, source, { zone: 'foundation', index: i }, scoring)
    }
  }
  return null
}

/**
 * Finds the next available card (waste top or tableau top) that can move onto a foundation.
 * Used by right-click board sweep and auto-complete.
 */
export function stepAnyFoundationMove(
  state: SolitaireState,
  scoring: ScoringMode,
): SolitaireState | null {
  if (state.won) return null

  let bestMove: { source: PileLocation; foundationIndex: number; rank: Rank } | null = null

  // Check waste top
  if (state.waste.length > 0) {
    const topWaste = state.waste[state.waste.length - 1]
    for (let fIdx = 0; fIdx < 4; fIdx++) {
      if (canPlaceOnFoundation(topWaste, state.foundations[fIdx])) {
        bestMove = { source: { zone: 'waste' }, foundationIndex: fIdx, rank: topWaste.rank }
        break
      }
    }
  }

  // Check 7 tableau tops
  for (let colIndex = 0; colIndex < 7; colIndex++) {
    const col = state.tableau[colIndex]
    if (col.length === 0) continue
    const topCard = col[col.length - 1]
    if (!topCard.faceUp) continue
    for (let fIdx = 0; fIdx < 4; fIdx++) {
      if (canPlaceOnFoundation(topCard, state.foundations[fIdx])) {
        if (!bestMove || topCard.rank < bestMove.rank) {
          bestMove = {
            source: { zone: 'tableau', index: colIndex, cardIndex: col.length - 1 },
            foundationIndex: fIdx,
            rank: topCard.rank,
          }
        }
        break
      }
    }
  }

  if (!bestMove) return null
  return moveCards(
    state,
    bestMove.source,
    { zone: 'foundation', index: bestMove.foundationIndex },
    scoring,
  )
}

/** True when all tableau cards are face up and stock is empty (waste <= 1 or empty), allowing one-click auto-complete. */
export function canAutoComplete(state: SolitaireState): boolean {
  if (state.won) return false
  if (state.stock.length > 0 || state.waste.length > 1) return false
  return state.tableau.every((col) => col.every((card) => card.faceUp))
}

/** Moves the lowest-rank available card onto its foundation. */
export function stepAutoComplete(
  state: SolitaireState,
  scoring: ScoringMode,
): SolitaireState | null {
  return stepAnyFoundationMove(state, scoring)
}

/** Format score according to authentic Win95 display (Vegas uses $ currency). */
export function formatSolitaireScore(score: number, scoring: ScoringMode): string {
  if (scoring === 'vegas') {
    return score < 0 ? `-$${Math.abs(score)}` : `$${score}`
  }
  return String(score)
}
