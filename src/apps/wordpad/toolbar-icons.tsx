function StdIcon({ index }: { index: number }) {
  return (
    <span
      className="w95-wp-icon w95-wp-icon--std"
      style={{ backgroundPosition: `${-index * 16}px 0` }}
      aria-hidden="true"
    />
  )
}

function FmtIcon({ index }: { index: number }) {
  return (
    <span
      className="w95-wp-icon w95-wp-icon--fmt"
      style={{ backgroundPosition: `${-index * 16}px 0` }}
      aria-hidden="true"
    />
  )
}

export function NewDocGlyph() {
  return <StdIcon index={0} />
}

export function OpenDocGlyph() {
  return <StdIcon index={1} />
}

export function SaveGlyph() {
  return <StdIcon index={2} />
}

export function PrintGlyph() {
  return <StdIcon index={3} />
}

export function CutGlyph() {
  return <StdIcon index={6} />
}

export function CopyGlyph() {
  return <StdIcon index={7} />
}

export function PasteGlyph() {
  return <StdIcon index={8} />
}

export function UndoGlyph() {
  return <StdIcon index={9} />
}

export function DateTimeGlyph() {
  return <StdIcon index={10} />
}

export function BoldGlyph() {
  return <FmtIcon index={0} />
}

export function ItalicGlyph() {
  return <FmtIcon index={1} />
}

export function UnderlineGlyph() {
  return <FmtIcon index={2} />
}

export function ColorGlyph() {
  return <FmtIcon index={3} />
}

export function AlignGlyph({ align }: { align: 'left' | 'center' | 'right' }) {
  const idx = align === 'left' ? 4 : align === 'center' ? 5 : 6
  return <FmtIcon index={idx} />
}

export function BulletListGlyph() {
  return <FmtIcon index={7} />
}
