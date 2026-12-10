export type PaintTool =
  | 'free-select'
  | 'select'
  | 'eraser'
  | 'fill'
  | 'eyedropper'
  | 'magnifier'
  | 'pencil'
  | 'brush'
  | 'airbrush'
  | 'text'
  | 'line'
  | 'curve'
  | 'rect'
  | 'polygon'
  | 'ellipse'
  | 'round-rect'

export function PaintToolGlyph({ tool }: { tool: PaintTool }) {
  switch (tool) {
    case 'free-select':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <path
            d="M8 1 L10 5 L14 6 L11 9 L12 14 L8 11 L4 14 L5 9 L2 6 L6 5 Z"
            fill="none"
            stroke="#000000"
            strokeWidth="1"
            strokeDasharray="2 1"
          />
        </svg>
      )
    case 'select':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect
            x="2"
            y="3"
            width="12"
            height="10"
            fill="none"
            stroke="#000000"
            strokeWidth="1"
            strokeDasharray="2 1"
          />
        </svg>
      )
    case 'eraser':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <polygon points="3,11 8,4 14,7 9,14" fill="#ffc0cb" stroke="#000000" strokeWidth="1" />
          <polygon points="3,11 6,7 11,10 9,14" fill="#ffffff" stroke="#000000" strokeWidth="1" />
        </svg>
      )
    case 'fill':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <polygon points="4,8 9,3 13,7 8,12" fill="#c0c0c0" stroke="#000000" strokeWidth="1" />
          <path d="M4,8 L2,12 L5,13 L6,10 Z" fill="#0000ff" />
          <rect x="2" y="13" width="2" height="2" fill="#0000ff" />
        </svg>
      )
    case 'eyedropper':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <line x1="13" y1="3" x2="10" y2="6" stroke="#000000" strokeWidth="3" />
          <line x1="10" y1="6" x2="4" y2="12" stroke="#000000" strokeWidth="2" />
          <rect x="2" y="12" width="2" height="2" fill="#000000" />
        </svg>
      )
    case 'magnifier':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <circle cx="7" cy="7" r="4" fill="#c0ffff" stroke="#000000" strokeWidth="1.2" />
          <line x1="10" y1="10" x2="14" y2="14" stroke="#000000" strokeWidth="2" />
        </svg>
      )
    case 'pencil':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <polygon points="11,2 14,5 6,13 3,10" fill="#ffff00" stroke="#000000" strokeWidth="1" />
          <polygon points="3,10 6,13 2,14" fill="#c08040" stroke="#000000" strokeWidth="1" />
          <rect x="11" y="2" width="3" height="2" fill="#ff8080" />
        </svg>
      )
    case 'brush':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <line x1="13" y1="2" x2="7" y2="9" stroke="#804000" strokeWidth="2.2" />
          <polygon points="7,9 9,11 5,14 3,13" fill="#000000" />
        </svg>
      )
    case 'airbrush':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="8" y="6" width="5" height="8" fill="#8080ff" stroke="#000000" strokeWidth="1" />
          <rect x="9" y="4" width="3" height="2" fill="#c0c0c0" stroke="#000000" strokeWidth="1" />
          <rect x="5" y="3" width="1" height="1" fill="#000000" />
          <rect x="3" y="4" width="1" height="1" fill="#000000" />
          <rect x="6" y="5" width="1" height="1" fill="#000000" />
          <rect x="4" y="6" width="1" height="1" fill="#000000" />
          <rect x="2" y="2" width="1" height="1" fill="#000000" />
        </svg>
      )
    case 'text':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <text x="3" y="13" fontFamily="Georgia, serif" fontSize="13" fontWeight="bold" fill="#000000">
            A
          </text>
        </svg>
      )
    case 'line':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <line x1="2" y1="13" x2="13" y2="2" stroke="#000000" strokeWidth="1.5" />
        </svg>
      )
    case 'curve':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2,12 C5,2 11,14 14,4" fill="none" stroke="#000000" strokeWidth="1.4" />
        </svg>
      )
    case 'rect':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="4" width="12" height="8" fill="none" stroke="#000000" strokeWidth="1.2" />
        </svg>
      )
    case 'polygon':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <polygon points="3,12 6,3 13,6 10,12" fill="none" stroke="#000000" strokeWidth="1.2" />
        </svg>
      )
    case 'ellipse':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <ellipse cx="8" cy="8" rx="6" ry="4" fill="none" stroke="#000000" strokeWidth="1.2" />
        </svg>
      )
    case 'round-rect':
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <rect
            x="2"
            y="4"
            width="12"
            height="8"
            rx="3"
            ry="3"
            fill="none"
            stroke="#000000"
            strokeWidth="1.2"
          />
        </svg>
      )
  }
}
