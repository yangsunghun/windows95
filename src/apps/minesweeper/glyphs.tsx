import type { GameStatus } from './engine'

export function MineGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="6" y="1" width="2" height="12" fill="#000000" />
      <rect x="1" y="6" width="12" height="2" fill="#000000" />
      <rect x="2" y="2" width="2" height="2" fill="#000000" />
      <rect x="10" y="2" width="2" height="2" fill="#000000" />
      <rect x="2" y="10" width="2" height="2" fill="#000000" />
      <rect x="10" y="10" width="2" height="2" fill="#000000" />
      <rect x="4" y="3" width="6" height="8" fill="#000000" />
      <rect x="3" y="4" width="8" height="6" fill="#000000" />
      <rect x="5" y="5" width="2" height="2" fill="#ffffff" />
    </svg>
  )
}

export function WrongFlagGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="6" y="1" width="2" height="12" fill="#000000" />
      <rect x="1" y="6" width="12" height="2" fill="#000000" />
      <rect x="4" y="3" width="6" height="8" fill="#000000" />
      <rect x="3" y="4" width="8" height="6" fill="#000000" />
      <rect x="5" y="5" width="2" height="2" fill="#ffffff" />
      <path d="M2 2 L12 12 M12 2 L2 12" stroke="#ff0000" strokeWidth="1.8" />
    </svg>
  )
}

export function FlagGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden="true">
      {/* Red pennant */}
      <polygon points="8,2 3,5 8,8" fill="#ff0000" />
      {/* Pole */}
      <rect x="7" y="2" width="1.5" height="9" fill="#000000" />
      {/* Base */}
      <rect x="5" y="10" width="5" height="1.5" fill="#000000" />
      <rect x="3" y="11" width="9" height="2" fill="#000000" />
    </svg>
  )
}

export function SmileyGlyph({ status, tense }: { status: GameStatus; tense: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="9" cy="9" r="7.5" fill="#ffff00" stroke="#000000" strokeWidth="1.2" />
      {status === 'lost' ? (
        <>
          <path d="M5 5.5 L7.5 8 M7.5 5.5 L5 8" stroke="#000000" strokeWidth="1.3" />
          <path d="M10.5 5.5 L13 8 M13 5.5 L10.5 8" stroke="#000000" strokeWidth="1.3" />
          <path d="M5.5 13.5 Q9 10.2 12.5 13.5" fill="none" stroke="#000000" strokeWidth="1.3" />
        </>
      ) : status === 'won' ? (
        <>
          {/* Cool sunglasses */}
          <rect x="3.5" y="5.5" width="4.8" height="3.2" fill="#000000" />
          <rect x="9.7" y="5.5" width="4.8" height="3.2" fill="#000000" />
          <line x1="2.2" y1="6.4" x2="15.8" y2="6.4" stroke="#000000" strokeWidth="1.2" />
          <rect x="4.5" y="6.3" width="1.2" height="1" fill="#ffffff" />
          <rect x="10.7" y="6.3" width="1.2" height="1" fill="#ffffff" />
          <path d="M5.5 11.3 Q9 14.5 12.5 11.3" fill="none" stroke="#000000" strokeWidth="1.3" />
        </>
      ) : tense ? (
        <>
          <circle cx="6.2" cy="6.8" r="1.2" fill="#000000" />
          <circle cx="11.8" cy="6.8" r="1.2" fill="#000000" />
          <circle cx="9" cy="12" r="2" fill="none" stroke="#000000" strokeWidth="1.3" />
        </>
      ) : (
        <>
          <circle cx="6.2" cy="6.8" r="1.15" fill="#000000" />
          <circle cx="11.8" cy="6.8" r="1.15" fill="#000000" />
          <path d="M5.5 11.2 Q9 14.3 12.5 11.2" fill="none" stroke="#000000" strokeWidth="1.3" />
        </>
      )}
    </svg>
  )
}
