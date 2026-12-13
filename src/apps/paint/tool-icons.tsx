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

const TOOL_SPRITE_INDEX: Record<PaintTool, number> = {
  'free-select': 0,
  select: 1,
  eraser: 2,
  fill: 3,
  eyedropper: 4,
  magnifier: 5,
  pencil: 6,
  brush: 7,
  airbrush: 8,
  text: 9,
  line: 10,
  curve: 11,
  rect: 12,
  polygon: 13,
  ellipse: 14,
  'round-rect': 15,
}

export function PaintToolGlyph({ tool }: { tool: PaintTool }) {
  const index = TOOL_SPRITE_INDEX[tool]
  return (
    <span
      className="w95-paint-tool-icon"
      style={{ backgroundPosition: `${-index * 16}px 0` }}
      aria-hidden="true"
    />
  )
}
