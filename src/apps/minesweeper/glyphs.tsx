import { useId } from 'react'
import type { GameStatus } from './engine'

type SegmentKey = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g'

const DIGIT_SEGMENTS: Record<string, readonly SegmentKey[]> = {
  '0': ['a', 'b', 'c', 'd', 'e', 'f'],
  '1': ['b', 'c'],
  '2': ['a', 'b', 'g', 'e', 'd'],
  '3': ['a', 'b', 'g', 'c', 'd'],
  '4': ['f', 'g', 'b', 'c'],
  '5': ['a', 'f', 'g', 'c', 'd'],
  '6': ['a', 'f', 'g', 'e', 'c', 'd'],
  '7': ['a', 'b', 'c'],
  '8': ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  '9': ['a', 'b', 'c', 'd', 'f', 'g'],
  '-': ['g'],
}

const SEGMENT_POLYGONS: Record<SegmentKey, string> = {
  a: '2,1 11,1 8,4 5,4',
  b: '12,2 12,11 11,11 9,9 9,5',
  c: '12,12 12,21 9,18 9,14 11,12',
  d: '2,22 11,22 8,19 5,19',
  e: '1,12 1,21 4,18 4,14 2,12',
  f: '1,2 1,11 2,11 4,9 4,5',
  g: '2,11 4,10 9,10 11,11 9,13 4,13',
}

const ALL_SEGMENTS: readonly SegmentKey[] = ['a', 'b', 'c', 'd', 'e', 'f', 'g']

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
  const patternId = useId()
  const chars = formatThreeDigits(value).split('')

  return (
    <div className="w95-mine-lcd" aria-label={`${ariaLabel}: ${value}`} role="status">
      <svg
        width="39"
        height="23"
        viewBox="0 0 39 23"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={patternId}
            width="2"
            height="2"
            patternUnits="userSpaceOnUse"
          >
            <rect width="2" height="2" fill="#000000" />
            <rect x="0" y="0" width="1" height="1" fill="#800000" />
            <rect x="1" y="1" width="1" height="1" fill="#800000" />
          </pattern>
        </defs>
        <rect width="39" height="23" fill="#000000" />
        {chars.map((ch, idx) => {
          const active = DIGIT_SEGMENTS[ch] ?? []
          return (
            <g key={idx} transform={`translate(${idx * 13}, 0)`}>
              {ALL_SEGMENTS.map((seg) => (
                <polygon
                  key={seg}
                  points={SEGMENT_POLYGONS[seg]}
                  fill={active.includes(seg) ? '#ff0000' : `url(#${patternId})`}
                />
              ))}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function MineGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      {/* Horizontal & vertical 1px spikes */}
      <rect x="7" y="1" width="1" height="13" fill="#000000" />
      <rect x="1" y="7" width="13" height="1" fill="#000000" />
      {/* Diagonal 1px spikes */}
      <rect x="3" y="3" width="1" height="1" fill="#000000" />
      <rect x="11" y="3" width="1" height="1" fill="#000000" />
      <rect x="3" y="11" width="1" height="1" fill="#000000" />
      <rect x="11" y="11" width="1" height="1" fill="#000000" />
      {/* Rounded body */}
      <rect x="5" y="3" width="5" height="9" fill="#000000" />
      <rect x="3" y="5" width="9" height="5" fill="#000000" />
      <rect x="4" y="4" width="7" height="7" fill="#000000" />
      {/* Classic 2x2 white highlight */}
      <rect x="5" y="5" width="2" height="2" fill="#ffffff" />
    </svg>
  )
}

export function WrongFlagGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="7" y="1" width="1" height="13" fill="#000000" />
      <rect x="1" y="7" width="13" height="1" fill="#000000" />
      <rect x="5" y="3" width="5" height="9" fill="#000000" />
      <rect x="3" y="5" width="9" height="5" fill="#000000" />
      <rect x="4" y="4" width="7" height="7" fill="#000000" />
      <rect x="5" y="5" width="2" height="2" fill="#ffffff" />
      {/* Crisp pixel red X */}
      <path
        d="M2 2h2v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1z"
        fill="#ff0000"
      />
      <path
        d="M11 2h2v2h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-2v-2h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1z"
        fill="#ff0000"
      />
    </svg>
  )
}

export function FlagGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      {/* Red pennant */}
      <rect x="7" y="3" width="2" height="5" fill="#ff0000" />
      <rect x="5" y="4" width="2" height="3" fill="#ff0000" />
      <rect x="4" y="5" width="1" height="1" fill="#ff0000" />
      {/* Black pole */}
      <rect x="8" y="3" width="1" height="8" fill="#000000" />
      {/* Two-tier base */}
      <rect x="6" y="10" width="4" height="1" fill="#000000" />
      <rect x="4" y="11" width="8" height="2" fill="#000000" />
    </svg>
  )
}

export function QuestionGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="5" y="3" width="5" height="2" fill="#000000" />
      <rect x="4" y="4" width="2" height="2" fill="#000000" />
      <rect x="9" y="4" width="2" height="3" fill="#000000" />
      <rect x="8" y="7" width="2" height="1" fill="#000000" />
      <rect x="7" y="8" width="2" height="2" fill="#000000" />
      <rect x="7" y="11" width="2" height="2" fill="#000000" />
    </svg>
  )
}

export function NumberGlyph({ value }: { value: number }) {
  switch (value) {
    case 1:
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="7" y="3" width="2" height="9" fill="#0000ff" />
          <rect x="6" y="4" width="1" height="2" fill="#0000ff" />
          <rect x="5" y="5" width="1" height="1" fill="#0000ff" />
          <rect x="5" y="11" width="6" height="2" fill="#0000ff" />
        </svg>
      )
    case 2:
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="4" y="3" width="7" height="2" fill="#008000" />
          <rect x="3" y="4" width="2" height="2" fill="#008000" />
          <rect x="10" y="4" width="2" height="3" fill="#008000" />
          <rect x="8" y="7" width="3" height="1" fill="#008000" />
          <rect x="6" y="8" width="3" height="1" fill="#008000" />
          <rect x="5" y="9" width="3" height="1" fill="#008000" />
          <rect x="4" y="10" width="3" height="1" fill="#008000" />
          <rect x="3" y="11" width="9" height="2" fill="#008000" />
        </svg>
      )
    case 3:
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="3" y="3" width="8" height="2" fill="#ff0000" />
          <rect x="10" y="4" width="2" height="3" fill="#ff0000" />
          <rect x="6" y="7" width="5" height="2" fill="#ff0000" />
          <rect x="10" y="9" width="2" height="3" fill="#ff0000" />
          <rect x="3" y="11" width="8" height="2" fill="#ff0000" />
        </svg>
      )
    case 4:
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="5" y="3" width="2" height="2" fill="#000080" />
          <rect x="4" y="5" width="2" height="2" fill="#000080" />
          <rect x="3" y="7" width="9" height="2" fill="#000080" />
          <rect x="8" y="3" width="2" height="10" fill="#000080" />
        </svg>
      )
    case 5:
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="3" y="3" width="9" height="2" fill="#800000" />
          <rect x="3" y="5" width="2" height="3" fill="#800000" />
          <rect x="3" y="7" width="8" height="2" fill="#800000" />
          <rect x="10" y="8" width="2" height="4" fill="#800000" />
          <rect x="3" y="11" width="8" height="2" fill="#800000" />
        </svg>
      )
    case 6:
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="5" y="3" width="6" height="2" fill="#008080" />
          <rect x="3" y="4" width="2" height="8" fill="#008080" />
          <rect x="5" y="7" width="6" height="2" fill="#008080" />
          <rect x="10" y="8" width="2" height="4" fill="#008080" />
          <rect x="5" y="11" width="6" height="2" fill="#008080" />
        </svg>
      )
    case 7:
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="3" y="3" width="9" height="2" fill="#000000" />
          <rect x="10" y="5" width="2" height="2" fill="#000000" />
          <rect x="9" y="7" width="2" height="2" fill="#000000" />
          <rect x="8" y="9" width="2" height="2" fill="#000000" />
          <rect x="7" y="11" width="2" height="2" fill="#000000" />
        </svg>
      )
    case 8:
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="4" y="3" width="7" height="2" fill="#808080" />
          <rect x="3" y="4" width="2" height="3" fill="#808080" />
          <rect x="10" y="4" width="2" height="3" fill="#808080" />
          <rect x="4" y="7" width="7" height="2" fill="#808080" />
          <rect x="3" y="9" width="2" height="3" fill="#808080" />
          <rect x="10" y="9" width="2" height="3" fill="#808080" />
          <rect x="4" y="11" width="7" height="2" fill="#808080" />
        </svg>
      )
    default:
      return null
  }
}

export function SmileyGlyph({ status, tense }: { status: GameStatus; tense: boolean }) {
  return (
    <svg width="17" height="17" viewBox="0 0 17 17" shapeRendering="crispEdges" aria-hidden="true">
      {/* Yellow circle fill */}
      <rect x="5" y="1" width="7" height="15" fill="#ffff00" />
      <rect x="3" y="2" width="11" height="13" fill="#ffff00" />
      <rect x="2" y="3" width="13" height="11" fill="#ffff00" />
      <rect x="1" y="5" width="15" height="7" fill="#ffff00" />

      {/* Crisp 1px black pixel circle outline */}
      <rect x="5" y="0" width="7" height="1" fill="#000000" />
      <rect x="3" y="1" width="2" height="1" fill="#000000" />
      <rect x="12" y="1" width="2" height="1" fill="#000000" />
      <rect x="2" y="2" width="1" height="1" fill="#000000" />
      <rect x="14" y="2" width="1" height="1" fill="#000000" />
      <rect x="1" y="3" width="1" height="2" fill="#000000" />
      <rect x="15" y="3" width="1" height="2" fill="#000000" />
      <rect x="0" y="5" width="1" height="7" fill="#000000" />
      <rect x="16" y="5" width="1" height="7" fill="#000000" />
      <rect x="1" y="12" width="1" height="2" fill="#000000" />
      <rect x="15" y="12" width="1" height="2" fill="#000000" />
      <rect x="2" y="14" width="1" height="1" fill="#000000" />
      <rect x="14" y="14" width="1" height="1" fill="#000000" />
      <rect x="3" y="15" width="2" height="1" fill="#000000" />
      <rect x="12" y="15" width="2" height="1" fill="#000000" />
      <rect x="5" y="16" width="7" height="1" fill="#000000" />

      {status === 'lost' ? (
        <>
          {/* Left X eye */}
          <rect x="4" y="5" width="1" height="1" fill="#000000" />
          <rect x="6" y="5" width="1" height="1" fill="#000000" />
          <rect x="5" y="6" width="1" height="1" fill="#000000" />
          <rect x="4" y="7" width="1" height="1" fill="#000000" />
          <rect x="6" y="7" width="1" height="1" fill="#000000" />
          {/* Right X eye */}
          <rect x="10" y="5" width="1" height="1" fill="#000000" />
          <rect x="12" y="5" width="1" height="1" fill="#000000" />
          <rect x="11" y="6" width="1" height="1" fill="#000000" />
          <rect x="10" y="7" width="1" height="1" fill="#000000" />
          <rect x="12" y="7" width="1" height="1" fill="#000000" />
          {/* Frown */}
          <rect x="6" y="11" width="5" height="1" fill="#000000" />
          <rect x="5" y="12" width="1" height="1" fill="#000000" />
          <rect x="11" y="12" width="1" height="1" fill="#000000" />
          <rect x="4" y="13" width="1" height="1" fill="#000000" />
          <rect x="12" y="13" width="1" height="1" fill="#000000" />
        </>
      ) : status === 'won' ? (
        <>
          {/* Sunglasses */}
          <rect x="2" y="6" width="13" height="1" fill="#000000" />
          <rect x="3" y="5" width="5" height="3" fill="#000000" />
          <rect x="9" y="5" width="5" height="3" fill="#000000" />
          <rect x="4" y="8" width="3" height="1" fill="#000000" />
          <rect x="10" y="8" width="3" height="1" fill="#000000" />
          <rect x="4" y="6" width="1" height="1" fill="#ffffff" />
          <rect x="10" y="6" width="1" height="1" fill="#ffffff" />
          {/* Smile */}
          <rect x="4" y="11" width="1" height="1" fill="#000000" />
          <rect x="12" y="11" width="1" height="1" fill="#000000" />
          <rect x="5" y="12" width="1" height="1" fill="#000000" />
          <rect x="11" y="12" width="1" height="1" fill="#000000" />
          <rect x="6" y="13" width="5" height="1" fill="#000000" />
        </>
      ) : tense ? (
        <>
          {/* Eyes */}
          <rect x="5" y="5" width="2" height="2" fill="#000000" />
          <rect x="10" y="5" width="2" height="2" fill="#000000" />
          {/* Surprised O mouth */}
          <rect x="7" y="10" width="3" height="1" fill="#000000" />
          <rect x="6" y="11" width="1" height="2" fill="#000000" />
          <rect x="10" y="11" width="1" height="2" fill="#000000" />
          <rect x="7" y="13" width="3" height="1" fill="#000000" />
        </>
      ) : (
        <>
          {/* Classic happy eyes */}
          <rect x="5" y="5" width="2" height="2" fill="#000000" />
          <rect x="10" y="5" width="2" height="2" fill="#000000" />
          {/* Classic smile */}
          <rect x="4" y="10" width="1" height="1" fill="#000000" />
          <rect x="12" y="10" width="1" height="1" fill="#000000" />
          <rect x="5" y="11" width="1" height="1" fill="#000000" />
          <rect x="11" y="11" width="1" height="1" fill="#000000" />
          <rect x="6" y="12" width="5" height="1" fill="#000000" />
        </>
      )}
    </svg>
  )
}
