import { useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import { CloseGlyph } from '../../components/win95-window'
import { useI18n } from '../../i18n/use-i18n'
import { patternMasksToDataUrl } from '../../theme/desktop-patterns'

type Props = {
  open: boolean
  initialRows: readonly number[]
  foreground: string
  background: string
  onCancel: () => void
  onSave: (rows: number[]) => void
}

function togglePixel(rows: number[], row: number, col: number): number[] {
  const next = [...rows]
  const bit = 7 - col
  next[row] ^= 1 << bit
  return next
}

export function PatternEditorDialog({
  open,
  initialRows,
  foreground,
  background,
  onCancel,
  onSave,
}: Props) {
  const { t } = useI18n()
  const [rows, setRows] = useState<number[]>(() => [...initialRows])

  if (!open) return null

  const previewUrl = patternMasksToDataUrl(rows, foreground, background)

  return (
    <div className="w95-modal-backdrop" role="presentation" onMouseDown={onCancel}>
      <div
        className="w95-pattern-editor-dialog w95-window-frame"
        role="dialog"
        aria-modal="true"
        aria-labelledby="w95-pattern-editor-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="w95-window__inside">
          <div className="w95-titlebar">
            <div className="w95-titlebar__label" id="w95-pattern-editor-title">
              <span>{t('display.patternEditorTitle')}</span>
            </div>
            <div className="w95-titlebar__controls">
              <button type="button" className="w95-titlebtn w95-bevel-out" aria-label="close" onClick={onCancel}>
                <CloseGlyph />
              </button>
            </div>
          </div>
          <div className="w95-body w95-pattern-editor">
            <div
              className="w95-pattern-editor__preview"
              style={{
                backgroundColor: background,
                backgroundImage: previewUrl ? `url(${previewUrl})` : undefined,
                backgroundRepeat: 'repeat',
              }}
            />
            <div className="w95-pattern-editor__grid" role="grid" aria-label={t('display.patternEditorTitle')}>
              {rows.map((rowMask, row) => (
                <div key={row} className="w95-pattern-editor__row">
                  {Array.from({ length: 8 }, (_, col) => {
                    const bit = (rowMask >> (7 - col)) & 1
                    return (
                      <button
                        key={col}
                        type="button"
                        className={`w95-pattern-editor__cell${bit ? ' w95-pattern-editor__cell--on' : ''}`}
                        style={{
                          backgroundColor: bit ? foreground : background,
                        }}
                        aria-pressed={bit === 1}
                        onClick={() => setRows((prev) => togglePixel(prev, row, col))}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
            <div className="w95-pattern-editor__actions">
              <Win95Button className="w95-btn--default" onClick={() => onSave(rows)}>
                {t('common.ok')}
              </Win95Button>
              <Win95Button onClick={onCancel}>{t('common.cancel')}</Win95Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}