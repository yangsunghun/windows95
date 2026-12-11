import { getRankLabel, getSuitColor, type Card, type DeckBackId, type Rank, type Suit } from './engine'

function SuitSymbol({
  suit,
  size = 11,
  inverted = false,
}: {
  suit: Suit
  size?: number
  inverted?: boolean
}) {
  const color = getSuitColor(suit) === 'red' ? '#ff0000' : '#000000'
  const transform = inverted ? 'rotate(180 6 6)' : undefined

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <g transform={transform} fill={color}>
        {suit === 'hearts' && (
          <>
            <rect x="2" y="2" width="3" height="1" />
            <rect x="7" y="2" width="3" height="1" />
            <rect x="1" y="3" width="10" height="3" />
            <rect x="2" y="6" width="8" height="2" />
            <rect x="3" y="8" width="6" height="1" />
            <rect x="4" y="9" width="4" height="1" />
            <rect x="5" y="10" width="2" height="1" />
          </>
        )}
        {suit === 'diamonds' && (
          <>
            <rect x="5" y="1" width="2" height="1" />
            <rect x="4" y="2" width="4" height="1" />
            <rect x="3" y="3" width="6" height="1" />
            <rect x="2" y="4" width="8" height="1" />
            <rect x="1" y="5" width="10" height="2" />
            <rect x="2" y="7" width="8" height="1" />
            <rect x="3" y="8" width="6" height="1" />
            <rect x="4" y="9" width="4" height="1" />
            <rect x="5" y="10" width="2" height="1" />
          </>
        )}
        {suit === 'spades' && (
          <>
            <rect x="5" y="1" width="2" height="1" />
            <rect x="4" y="2" width="4" height="1" />
            <rect x="3" y="3" width="6" height="1" />
            <rect x="2" y="4" width="8" height="1" />
            <rect x="1" y="5" width="10" height="3" />
            <rect x="2" y="8" width="3" height="1" />
            <rect x="7" y="8" width="3" height="1" />
            <rect x="5" y="8" width="2" height="2" />
            <rect x="4" y="10" width="4" height="1" />
          </>
        )}
        {suit === 'clubs' && (
          <>
            <rect x="4" y="1" width="4" height="3" />
            <rect x="5" y="4" width="2" height="1" />
            <rect x="1" y="5" width="4" height="3" />
            <rect x="7" y="5" width="4" height="3" />
            <rect x="4" y="5" width="4" height="3" />
            <rect x="5" y="8" width="2" height="2" />
            <rect x="4" y="10" width="4" height="1" />
          </>
        )}
      </g>
    </svg>
  )
}

type PipPos = [x: number, y: number, inverted?: boolean]

// Pip coordinates inside the inner 45×76 pip box (percentage of box width/height)
const PIP_LAYOUTS: Record<number, PipPos[]> = {
  1: [[50, 50]],
  2: [
    [50, 16],
    [50, 84, true],
  ],
  3: [
    [50, 16],
    [50, 50],
    [50, 84, true],
  ],
  4: [
    [26, 16],
    [74, 16],
    [26, 84, true],
    [74, 84, true],
  ],
  5: [
    [26, 16],
    [74, 16],
    [50, 50],
    [26, 84, true],
    [74, 84, true],
  ],
  6: [
    [26, 16],
    [74, 16],
    [26, 50],
    [74, 50],
    [26, 84, true],
    [74, 84, true],
  ],
  7: [
    [26, 16],
    [74, 16],
    [50, 33],
    [26, 50],
    [74, 50],
    [26, 84, true],
    [74, 84, true],
  ],
  8: [
    [26, 16],
    [74, 16],
    [50, 33],
    [26, 50],
    [74, 50],
    [50, 67, true],
    [26, 84, true],
    [74, 84, true],
  ],
  9: [
    [26, 14],
    [74, 14],
    [26, 38],
    [74, 38],
    [50, 50],
    [26, 62, true],
    [74, 62, true],
    [26, 86, true],
    [74, 86, true],
  ],
  10: [
    [26, 14],
    [74, 14],
    [50, 26],
    [26, 38],
    [74, 38],
    [26, 62, true],
    [74, 62, true],
    [50, 74, true],
    [26, 86, true],
    [74, 86, true],
  ],
}

function CourtCardArt({ rank, suit }: { rank: Rank; suit: Suit }) {
  const isRed = getSuitColor(suit) === 'red'
  const primary = isRed ? '#c80000' : '#000080'
  const accent = '#d4a000'
  const robe = isRed ? '#ff0000' : '#0038a8'

  return (
    <div className="w95-sol-court">
      <svg width="43" height="68" viewBox="0 0 43 68" shapeRendering="crispEdges" aria-hidden="true">
        {/* Classic Win95 inner court frame */}
        <rect x="0" y="0" width="43" height="68" fill="#fffdf0" stroke="#808080" strokeWidth="1" />
        <rect x="2" y="2" width="39" height="64" fill="none" stroke={primary} strokeWidth="1" />

        {/* Decorative checkered banner top & bottom */}
        <rect x="4" y="4" width="35" height="6" fill={primary} />
        <rect x="4" y="58" width="35" height="6" fill={primary} />
        <rect x="6" y="6" width="31" height="2" fill={accent} />
        <rect x="6" y="60" width="31" height="2" fill={accent} />

        {/* Crown / Royal headgear */}
        {rank === 13 && (
          <>
            <rect x="13" y="13" width="17" height="5" fill={accent} />
            <rect x="13" y="11" width="3" height="2" fill={accent} />
            <rect x="20" y="10" width="3" height="3" fill={accent} />
            <rect x="27" y="11" width="3" height="2" fill={accent} />
            <rect x="16" y="14" width="2" height="2" fill="#ff0000" />
            <rect x="25" y="14" width="2" height="2" fill="#ff0000" />
          </>
        )}
        {rank === 12 && (
          <>
            <rect x="14" y="13" width="15" height="4" fill={accent} />
            <rect x="15" y="11" width="2" height="2" fill={accent} />
            <rect x="21" y="10" width="1" height="3" fill={accent} />
            <rect x="26" y="11" width="2" height="2" fill={accent} />
            <rect x="20" y="14" width="3" height="2" fill="#00a8ff" />
          </>
        )}
        {rank === 11 && (
          <>
            <rect x="13" y="13" width="17" height="4" fill={robe} />
            <rect x="11" y="16" width="21" height="2" fill={accent} />
            <rect x="27" y="10" width="4" height="3" fill="#ffffff" />
          </>
        )}

        {/* Face */}
        <rect x="15" y="18" width="13" height="12" fill="#ffd8b0" />
        <rect x="15" y="18" width="2" height="12" fill={rank === 12 ? '#d4a000' : '#402810'} />
        <rect x="26" y="18" width="2" height="12" fill={rank === 12 ? '#d4a000' : '#402810'} />
        {/* Eyes */}
        <rect x="18" y="22" width="2" height="2" fill="#000000" />
        <rect x="23" y="22" width="2" height="2" fill="#000000" />
        {/* Beard / Collar */}
        {rank === 13 && <rect x="16" y="27" width="11" height="4" fill="#c0c0c0" />}
        {rank === 12 && <rect x="19" y="27" width="5" height="1" fill="#d04040" />}
        {rank === 11 && <rect x="19" y="27" width="5" height="1" fill="#804020" />}

        {/* Royal tunic / sash */}
        <rect x="10" y="31" width="23" height="24" fill={robe} />
        <rect x="17" y="31" width="9" height="24" fill={accent} />
        <rect x="19" y="31" width="5" height="24" fill="#ffffff" />
        {/* Diagonal belt */}
        <rect x="11" y="36" width="21" height="3" fill="#000000" />
        <rect x="19" y="35" width="5" height="5" fill={accent} />

        {/* Emblem in center */}
        <rect x="18" y="44" width="7" height="7" fill={primary} />
        <rect x="20" y="46" width="3" height="3" fill="#ffffff" />
      </svg>
    </div>
  )
}

export function CardBackArt({ deckBack }: { deckBack: DeckBackId }) {
  return (
    <div className="w95-sol-card w95-sol-card--back" aria-hidden="true">
      <svg width="69" height="94" viewBox="0 0 69 94" shapeRendering="crispEdges">
        <rect x="0" y="0" width="69" height="94" fill="#ffffff" />
        {deckBack === 'crosshatch' && (
          <>
            <defs>
              <pattern id="w95-back-blue" width="6" height="6" patternUnits="userSpaceOnUse">
                <rect width="6" height="6" fill="#000080" />
                <path d="M0 0L6 6M6 0L0 6" stroke="#0080ff" strokeWidth="1" />
              </pattern>
            </defs>
            <rect x="3" y="3" width="63" height="88" fill="url(#w95-back-blue)" stroke="#000080" />
            <rect x="6" y="6" width="57" height="82" fill="none" stroke="#ffffff" strokeWidth="1" />
            <rect x="24" y="35" width="21" height="24" fill="#000080" stroke="#ffffff" />
            <rect x="28" y="39" width="13" height="16" fill="#00ffff" />
            <rect x="31" y="42" width="7" height="10" fill="#000080" />
          </>
        )}

        {deckBack === 'red-weave' && (
          <>
            <defs>
              <pattern id="w95-back-red" width="8" height="8" patternUnits="userSpaceOnUse">
                <rect width="8" height="8" fill="#800000" />
                <rect x="0" y="0" width="4" height="4" fill="#c00000" />
                <rect x="4" y="4" width="4" height="4" fill="#c00000" />
                <rect x="2" y="2" width="1" height="1" fill="#ffff00" />
                <rect x="6" y="6" width="1" height="1" fill="#ffff00" />
              </pattern>
            </defs>
            <rect x="3" y="3" width="63" height="88" fill="url(#w95-back-red)" stroke="#800000" />
            <rect x="6" y="6" width="57" height="82" fill="none" stroke="#ffd700" strokeWidth="1" />
            <polygon points="34,20 52,47 34,74 16,47" fill="#800000" stroke="#ffd700" strokeWidth="1" />
            <polygon points="34,30 44,47 34,64 24,47" fill="#ff0000" stroke="#ffffff" strokeWidth="1" />
          </>
        )}

        {deckBack === 'castle' && (
          <>
            {/* Night sky */}
            <rect x="3" y="3" width="63" height="88" fill="#000040" />
            <rect x="3" y="3" width="63" height="46" fill="#000080" />
            {/* Moon */}
            <rect x="46" y="10" width="12" height="12" fill="#ffff80" />
            <rect x="50" y="12" width="8" height="8" fill="#000080" />
            {/* Stars */}
            <rect x="10" y="10" width="2" height="2" fill="#ffffff" />
            <rect x="24" y="14" width="2" height="2" fill="#ffffff" />
            <rect x="34" y="9" width="1" height="1" fill="#ffff80" />
            {/* Bats */}
            <rect x="14" y="24" width="2" height="1" fill="#000000" />
            <rect x="16" y="25" width="3" height="1" fill="#000000" />
            <rect x="19" y="24" width="2" height="1" fill="#000000" />
            {/* Hill */}
            <rect x="3" y="66" width="63" height="25" fill="#004000" />
            <rect x="8" y="60" width="53" height="10" fill="#004000" />
            {/* Castle silhouette */}
            <rect x="14" y="36" width="10" height="34" fill="#606080" />
            <rect x="45" y="36" width="10" height="34" fill="#606080" />
            <rect x="24" y="42" width="21" height="28" fill="#8080a0" />
            {/* Battlements & roofs */}
            <polygon points="14,36 19,24 24,36" fill="#800080" />
            <polygon points="45,36 50,24 55,36" fill="#800080" />
            <rect x="26" y="38" width="4" height="4" fill="#8080a0" />
            <rect x="33" y="38" width="4" height="4" fill="#8080a0" />
            <rect x="40" y="38" width="4" height="4" fill="#8080a0" />
            {/* Lit windows & gate */}
            <rect x="18" y="44" width="3" height="5" fill="#ffff00" />
            <rect x="48" y="44" width="3" height="5" fill="#ffff00" />
            <rect x="31" y="54" width="7" height="16" fill="#402000" />
          </>
        )}

        {deckBack === 'beach' && (
          <>
            {/* Sky */}
            <rect x="3" y="3" width="63" height="52" fill="#00c0ff" />
            {/* Sun */}
            <rect x="44" y="10" width="14" height="14" fill="#ffff00" />
            <rect x="46" y="8" width="10" height="18" fill="#ffff00" />
            <rect x="42" y="12" width="18" height="10" fill="#ffff00" />
            {/* Sea */}
            <rect x="3" y="55" width="63" height="16" fill="#0000c0" />
            <rect x="8" y="60" width="16" height="2" fill="#00ffff" />
            <rect x="36" y="64" width="22" height="2" fill="#00ffff" />
            {/* Sand */}
            <rect x="3" y="71" width="63" height="20" fill="#ffd860" />
            {/* Palm tree */}
            <rect x="16" y="34" width="5" height="44" fill="#804000" />
            <rect x="18" y="28" width="5" height="10" fill="#804000" />
            <rect x="6" y="24" width="16" height="4" fill="#008000" />
            <rect x="18" y="20" width="18" height="5" fill="#00a000" />
            <rect x="10" y="18" width="14" height="4" fill="#00c000" />
            <rect x="22" y="26" width="14" height="4" fill="#008000" />
          </>
        )}

        {deckBack === 'robot' && (
          <>
            <rect x="3" y="3" width="63" height="88" fill="#008080" />
            <rect x="6" y="6" width="57" height="82" fill="#004040" stroke="#00ffff" />
            {/* Antenna */}
            <rect x="33" y="10" width="3" height="10" fill="#c0c0c0" />
            <rect x="31" y="8" width="7" height="4" fill="#ff0000" />
            {/* Head */}
            <rect x="19" y="20" width="31" height="22" fill="#c0c0c0" stroke="#000000" />
            <rect x="24" y="26" width="7" height="6" fill="#ffff00" />
            <rect x="38" y="26" width="7" height="6" fill="#ffff00" />
            <rect x="26" y="28" width="3" height="2" fill="#000000" />
            <rect x="40" y="28" width="3" height="2" fill="#000000" />
            <rect x="25" y="36" width="19" height="3" fill="#000000" />
            <rect x="27" y="36" width="3" height="3" fill="#00ff00" />
            <rect x="33" y="36" width="3" height="3" fill="#00ff00" />
            <rect x="39" y="36" width="3" height="3" fill="#00ff00" />
            {/* Body */}
            <rect x="15" y="45" width="39" height="32" fill="#808080" stroke="#000000" />
            <rect x="21" y="51" width="27" height="18" fill="#000080" stroke="#ffffff" />
            <rect x="25" y="55" width="6" height="4" fill="#ff0000" />
            <rect x="34" y="55" width="10" height="4" fill="#00ff00" />
            <rect x="25" y="62" width="19" height="3" fill="#00ffff" />
          </>
        )}

        {deckBack === 'acorn' && (
          <>
            <rect x="3" y="3" width="63" height="88" fill="#006040" />
            <rect x="6" y="6" width="57" height="82" fill="none" stroke="#ffd040" strokeWidth="1" />
            <rect x="9" y="9" width="51" height="76" fill="none" stroke="#80e0a0" strokeWidth="1" />
            {/* Acorn / Oak motif */}
            <rect x="33" y="22" width="3" height="8" fill="#804000" />
            <rect x="21" y="30" width="27" height="12" fill="#603000" />
            <rect x="19" y="34" width="31" height="6" fill="#804810" />
            <rect x="23" y="42" width="23" height="20" fill="#c08020" />
            <rect x="26" y="62" width="17" height="6" fill="#c08020" />
            <rect x="30" y="68" width="9" height="4" fill="#c08020" />
            <rect x="33" y="72" width="3" height="3" fill="#603000" />
            {/* Highlight */}
            <rect x="26" y="45" width="4" height="12" fill="#ffd860" />
          </>
        )}
      </svg>
    </div>
  )
}

export function CardFaceArt({ card, selected = false }: { card: Card; selected?: boolean }) {
  const rankLabel = getRankLabel(card.rank)
  const colorClass = getSuitColor(card.suit) === 'red' ? 'is-red' : 'is-black'
  const isCourt = card.rank >= 11
  const pips = PIP_LAYOUTS[card.rank]

  return (
    <div
      className={`w95-sol-card w95-sol-card--face ${colorClass}${selected ? ' is-selected' : ''}`}
    >
      {/* Top-left corner index */}
      <div className="w95-sol-card__corner w95-sol-card__corner--tl">
        <span className="w95-sol-card__rank">{rankLabel}</span>
        <SuitSymbol suit={card.suit} size={9} />
      </div>

      {/* Center face */}
      {isCourt ? (
        <CourtCardArt rank={card.rank} suit={card.suit} />
      ) : (
        <div className="w95-sol-card__pips">
          {pips?.map(([x, y, inv], idx) => (
            <span
              key={idx}
              className="w95-sol-card__pip"
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <SuitSymbol suit={card.suit} size={card.rank === 1 ? 22 : 13} inverted={inv} />
            </span>
          ))}
        </div>
      )}

      {/* Bottom-right corner index */}
      <div className="w95-sol-card__corner w95-sol-card__corner--br">
        <span className="w95-sol-card__rank">{rankLabel}</span>
        <SuitSymbol suit={card.suit} size={9} inverted />
      </div>
    </div>
  )
}
