import type { Card, DeckBackId, Rank, Suit } from './engine'

export const CARD_WIDTH = 71
export const CARD_HEIGHT = 96
export const SHEET_COLS = 13
export const SHEET_ROWS = 6
export const SHEET_WIDTH = CARD_WIDTH * SHEET_COLS
export const SHEET_HEIGHT = CARD_HEIGHT * SHEET_ROWS
export const CARD_SHEET_SRC = '/solitaire/cards.png'

export type EmptySlotKind = 'stock-recycle' | 'stock-empty' | 'foundation' | 'tableau'

/** Row indices inside /solitaire/cards.png (extracted directly from Win95 cards.dll). */
const SUIT_ROW: Record<Suit, number> = {
  clubs: 0, // cards.dll IDs 1..13
  diamonds: 1, // cards.dll IDs 14..26
  hearts: 2, // cards.dll IDs 27..39
  spades: 3, // cards.dll IDs 40..52
}

/** Column indices on row 4 of /solitaire/cards.png (cards.dll IDs 54..65). */
const DECK_BACK_COL: Record<DeckBackId, number> = {
  crosshatch: 0, // ID 54 — Blue/Red Crosshatch
  'red-weave': 1, // ID 55 — Plaid / Basket Weave
  robot: 2, // ID 56 — Robot
  roses: 3, // ID 57 — Roses
  acorn: 4, // ID 58 — Black Acorn Vine
  vine: 5, // ID 59 — Blue Acorn Vine
  fish1: 6, // ID 60 — Cyan Fish
  fish2: 7, // ID 61 — Deep Sea Fish
  shell: 8, // ID 62 — Seashell
  castle: 9, // ID 63 — Castle
  beach: 10, // ID 64 — Beach
  hand: 11, // ID 65 — Card Sleeve
}

export function getCardFaceSpriteCoords(suit: Suit, rank: Rank): { col: number; row: number } {
  return { col: rank - 1, row: SUIT_ROW[suit] }
}

export function getCardBackSpriteCoords(deckBack: DeckBackId): { col: number; row: number } {
  return { col: DECK_BACK_COL[deckBack], row: 4 }
}

export function getEmptyStockSpriteCoords(
  kind: 'stock-empty' | 'stock-recycle',
): { col: number; row: number } {
  // Row 5: col 0 = cards.dll ID 67 (Red X), col 1 = cards.dll ID 68 (Green O)
  return { col: kind === 'stock-empty' ? 0 : 1, row: 5 }
}

// ============================================================================
// Sprite Sheet Image Preloader for Victory Bouncing Cards Canvas
// ============================================================================

let sheetImg: HTMLImageElement | null = null
let sheetPromise: Promise<HTMLImageElement> | null = null

export function loadCardSheet(): Promise<HTMLImageElement> {
  if (sheetImg && sheetImg.complete && sheetImg.naturalWidth > 0) {
    return Promise.resolve(sheetImg)
  }
  if (!sheetPromise) {
    sheetPromise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        sheetImg = img
        resolve(img)
      }
      img.onerror = (err) => {
        sheetPromise = null
        reject(err)
      }
      img.src = CARD_SHEET_SRC
    })
  }
  return sheetPromise
}

// Kick off preload immediately when the Solitaire module loads in browser
if (typeof window !== 'undefined') {
  void loadCardSheet().catch(() => {})
}

/**
 * Draws the exact authentic 71×96 Windows 95 cards.dll bitmap directly onto a 2D canvas
 * (used by the classic victory bouncing-cards cascade).
 */
export function drawCardOnCanvas(
  ctx: CanvasRenderingContext2D,
  card: Card,
  x: number,
  y: number,
  img?: HTMLImageElement | null,
): void {
  const source = img ?? sheetImg
  if (!source || !source.complete || source.naturalWidth === 0) return
  const { col, row } = getCardFaceSpriteCoords(card.suit, card.rank)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(
    source,
    col * CARD_WIDTH,
    row * CARD_HEIGHT,
    CARD_WIDTH,
    CARD_HEIGHT,
    Math.round(x),
    Math.round(y),
    CARD_WIDTH,
    CARD_HEIGHT,
  )
}
