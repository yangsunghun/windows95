import { getRankLabel, getSuitColor, type Card } from './engine'

export const CARD_WIDTH = 71
export const CARD_HEIGHT = 96

/** Draws a crisp classic Win95 playing card directly onto a 2D canvas for the victory cascade. */
export function drawCardOnCanvas(
  ctx: CanvasRenderingContext2D,
  card: Card,
  x: number,
  y: number,
): void {
  const w = CARD_WIDTH
  const h = CARD_HEIGHT
  const rx = Math.round(x)
  const ry = Math.round(y)
  const isRed = getSuitColor(card.suit) === 'red'
  const color = isRed ? '#ff0000' : '#000000'
  const rankStr = getRankLabel(card.rank)
  const suitGlyph =
    card.suit === 'hearts'
      ? '♥'
      : card.suit === 'diamonds'
        ? '♦'
        : card.suit === 'spades'
          ? '♠'
          : '♣'

  // Card body + 1px classic border
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(rx + 1, ry + 1, w - 2, h - 2)
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = 1
  ctx.strokeRect(rx + 0.5, ry + 0.5, w - 1, h - 1)

  // Corner rank + suit
  ctx.fillStyle = color
  ctx.font = 'bold 12px "MS Sans Serif", Arial, sans-serif'
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  ctx.fillText(rankStr, rx + 5, ry + 4)
  ctx.font = '12px Arial, sans-serif'
  ctx.fillText(suitGlyph, rx + 5, ry + 17)

  // Center big emblem
  ctx.font = card.rank >= 11 ? 'bold 28px Georgia, serif' : '28px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(card.rank >= 11 ? rankStr : suitGlyph, rx + w / 2, ry + h / 2)

  // Bottom-right
  ctx.font = 'bold 12px "MS Sans Serif", Arial, sans-serif'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'bottom'
  ctx.fillText(rankStr, rx + w - 5, ry + h - 4)
}
