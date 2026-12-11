import { useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Dialog } from '../../components/win95-dialog'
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

  const previewUrl = patternMasksToDataUrl(rows, foreground, background)

  return (
    <Win95Dialog
      open={open}
      title={t('display.patternEditorTitle')}
      titleId="w95-pattern-editor-title"
      dialogClassName="w95-pattern-editor-dialog"
      bodyClassName="w95-pattern-editor"
      onClose={onCancel}
    >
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
    </Win95Dialog>
  )
}
