import type { GameStatus } from './engine'

const DIGIT_ROW: Record<string, number> = {
  '-': 0,
  ' ': 1,
  '9': 2,
  '8': 3,
  '7': 4,
  '6': 5,
  '5': 6,
  '4': 7,
  '3': 8,
  '2': 9,
  '1': 10,
  '0': 11,
}

function formatThreeDigits(value: number): string {
  if (value < 0) {
    const clamped = Math.min(99, Math.abs(value))
    return `-${String(clamped).padStart(2, '0')}`
  }
  return String(Math.min(999, value)).padStart(3, '0')
}

export function SevenSegmentDisplay({
  value,
  ariaLabel,
}: {
  value: number
  ariaLabel: string
}) {
  const chars = formatThreeDigits(value).split('')
  return (
    <div className="w95-mine-lcd" aria-label={`${ariaLabel}: ${value}`} role="status">
      {chars.map((ch, idx) => {
        const row = DIGIT_ROW[ch] ?? 1
        return (
          <span
            key={idx}
            className="w95-mine-digit"
            style={{ backgroundPosition: `0 ${-row * 23}px` }}
            aria-hidden="true"
          />
        )
      })}
    </div>
  )
}

function TileSprite({ row }: { row: number }) {
  return (
    <span
      className="w95-mine-tile"
      style={{ backgroundPosition: `0 ${-row * 16}px` }}
      aria-hidden="true"
    />
  )
}

export function FlagGlyph() {
  return <TileSprite row={0} />
}

export function QuestionGlyph() {
  return <TileSprite row={1} />
}

export function MineGlyph() {
  return <TileSprite row={2} />
}

export function WrongFlagGlyph() {
  return <TileSprite row={3} />
}

export function NumberGlyph({ value }: { value: number }) {
  if (value < 1 || value > 8) return null
  return <TileSprite row={3 + value} />
}

export function SmileyGlyph({ status, tense }: { status: GameStatus; tense: boolean }) {
  const row = status === 'won' ? 1 : status === 'lost' ? 2 : tense ? 3 : 4
  return (
    <span
      className="w95-mine-face-sprite"
      style={{ backgroundPosition: `0 ${-row * 18}px` }}
      aria-hidden="true"
    />
  )
}
