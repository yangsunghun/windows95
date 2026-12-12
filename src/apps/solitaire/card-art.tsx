import {
  CARD_HEIGHT,
  CARD_WIDTH,
  getCardBackSpriteCoords,
  getCardFaceSpriteCoords,
  getEmptyStockSpriteCoords,
  type EmptySlotKind,
} from './card-canvas'
import type { Card, DeckBackId } from './engine'

export function CardBackArt({ deckBack }: { deckBack: DeckBackId }) {
  const { col, row } = getCardBackSpriteCoords(deckBack)
  return (
    <div
      className="w95-sol-sprite"
      style={{
        backgroundPosition: `${-col * CARD_WIDTH}px ${-row * CARD_HEIGHT}px`,
      }}
      aria-hidden="true"
    />
  )
}

export function CardFaceArt({ card, selected = false }: { card: Card; selected?: boolean }) {
  const { col, row } = getCardFaceSpriteCoords(card.suit, card.rank)
  return (
    <div
      className={`w95-sol-sprite${selected ? ' is-selected' : ''}`}
      style={{
        backgroundPosition: `${-col * CARD_WIDTH}px ${-row * CARD_HEIGHT}px`,
      }}
      aria-hidden="true"
    />
  )
}

export function EmptySlotArt({ kind }: { kind: EmptySlotKind }) {
  if (kind === 'stock-empty' || kind === 'stock-recycle') {
    const { col, row } = getEmptyStockSpriteCoords(kind)
    return (
      <div
        className="w95-sol-sprite w95-sol-slot-sprite"
        style={{
          backgroundPosition: `${-col * CARD_WIDTH}px ${-row * CARD_HEIGHT}px`,
        }}
        aria-hidden="true"
      />
    )
  }

  return (
    <div
      className={`w95-sol-empty-slot w95-sol-empty-slot--${kind}`}
      aria-hidden="true"
    />
  )
}
