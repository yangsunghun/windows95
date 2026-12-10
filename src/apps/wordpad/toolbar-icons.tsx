export function NewDocGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <polygon points="3,2 10,2 13,5 13,14 3,14" fill="#ffffff" stroke="#000000" strokeWidth="1" />
      <polyline points="10,2 10,5 13,5" fill="none" stroke="#000000" strokeWidth="1" />
    </svg>
  )
}

export function SaveGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="2" width="12" height="12" fill="#000080" stroke="#000000" strokeWidth="1" />
      <rect x="4" y="2" width="7" height="5" fill="#ffffff" />
      <rect x="8" y="3" width="2" height="3" fill="#000080" />
      <rect x="4" y="9" width="8" height="5" fill="#c0c0c0" />
    </svg>
  )
}

export function PrintGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="4" y="2" width="8" height="4" fill="#ffffff" stroke="#000000" strokeWidth="1" />
      <rect x="2" y="6" width="12" height="5" fill="#c0c0c0" stroke="#000000" strokeWidth="1" />
      <rect x="4" y="9" width="8" height="5" fill="#ffffff" stroke="#000000" strokeWidth="1" />
      <rect x="5" y="11" width="6" height="1" fill="#808080" />
    </svg>
  )
}

export function CutGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <line x1="5" y1="3" x2="10" y2="11" stroke="#000000" strokeWidth="1.3" />
      <line x1="11" y1="3" x2="6" y2="11" stroke="#000000" strokeWidth="1.3" />
      <circle cx="5" cy="12" r="2" fill="none" stroke="#000080" strokeWidth="1.2" />
      <circle cx="11" cy="12" r="2" fill="none" stroke="#000080" strokeWidth="1.2" />
    </svg>
  )
}

export function CopyGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="2" width="7" height="9" fill="#ffffff" stroke="#000000" strokeWidth="1" />
      <rect x="6" y="5" width="7" height="9" fill="#ffffff" stroke="#000000" strokeWidth="1" />
      <rect x="8" y="8" width="3" height="1" fill="#000080" />
      <rect x="8" y="10" width="3" height="1" fill="#000080" />
    </svg>
  )
}

export function PasteGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="3" y="3" width="9" height="11" fill="#804000" stroke="#000000" strokeWidth="1" />
      <rect x="5" y="2" width="5" height="2" fill="#c0c0c0" stroke="#000000" strokeWidth="1" />
      <rect x="6" y="6" width="7" height="8" fill="#ffffff" stroke="#000000" strokeWidth="1" />
      <rect x="8" y="9" width="3" height="1" fill="#000080" />
    </svg>
  )
}

export function UndoGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M3,7 L7,3 L7,6 C11,6 13,8 13,12 C11,10 9,9 7,9 L7,11 Z" fill="#000080" />
    </svg>
  )
}

export function DateTimeGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="3" width="12" height="11" fill="#ffffff" stroke="#000000" strokeWidth="1" />
      <rect x="2" y="3" width="12" height="3" fill="#c00000" />
      <circle cx="8" cy="10" r="3" fill="#ffff80" stroke="#000000" strokeWidth="1" />
      <line x1="8" y1="10" x2="8" y2="8" stroke="#000000" strokeWidth="1" />
      <line x1="8" y1="10" x2="10" y2="10" stroke="#000000" strokeWidth="1" />
    </svg>
  )
}

export function AlignGlyph({ align }: { align: 'left' | 'center' | 'right' }) {
  const rows =
    align === 'left'
      ? [
          [2, 12],
          [2, 8],
          [2, 12],
          [2, 9],
        ]
      : align === 'center'
        ? [
            [2, 12],
            [4, 8],
            [2, 12],
            [3, 10],
          ]
        : [
            [2, 12],
            [6, 8],
            [2, 12],
            [5, 9],
          ]
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      {rows.map(([x, w], i) => (
        <rect key={i} x={x} y={3 + i * 3} width={w} height="1" fill="#000000" />
      ))}
    </svg>
  )
}

export function BulletListGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      {[3, 7, 11].map((y) => (
        <g key={y}>
          <rect x="2" y={y} width="2" height="2" fill="#000000" />
          <rect x="6" y={y} width="8" height="1" fill="#000000" />
        </g>
      ))}
    </svg>
  )
}
