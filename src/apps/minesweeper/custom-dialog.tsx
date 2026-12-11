import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Win95Button } from '../../components/win95-button'
import { CloseGlyph } from '../../components/win95-window'
import { useI18n } from '../../i18n/use-i18n'
import { clampCustomConfig, type DifficultyConfig } from './engine'

type CustomDialogProps = {
  initialConfig: DifficultyConfig
  onConfirm: (config: DifficultyConfig) => void
  onCancel: () => void
}

export function CustomFieldDialog({ initialConfig, onConfirm, onCancel }: CustomDialogProps) {
  const { t } = useI18n()
  const [heightText, setHeightText] = useState(() => String(initialConfig.rows))
  const [widthText, setWidthText] = useState(() => String(initialConfig.cols))
  const [minesText, setMinesText] = useState(() => String(initialConfig.mines))
  const firstInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const input = firstInputRef.current
    if (input) {
      input.focus()
      input.select()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCancel()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onCancel])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const parsedRows = Number.parseInt(heightText, 10)
    const parsedCols = Number.parseInt(widthText, 10)
    const parsedMines = Number.parseInt(minesText, 10)
    const next = clampCustomConfig({
      rows: Number.isNaN(parsedRows) ? initialConfig.rows : parsedRows,
      cols: Number.isNaN(parsedCols) ? initialConfig.cols : parsedCols,
      mines: Number.isNaN(parsedMines) ? initialConfig.mines : parsedMines,
    })
    onConfirm(next)
  }

  return (
    <div className="w95-mine-modal" role="presentation" onMouseDown={onCancel}>
      <div
        className="w95-mine-dialog w95-mine-dialog--custom w95-window-frame"
        role="dialog"
        aria-modal="true"
        aria-labelledby="w95-mine-custom-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="w95-window__inside">
          <div className="w95-titlebar">
            <div className="w95-titlebar__label" id="w95-mine-custom-title">
              <span>{t('mine.customTitle')}</span>
            </div>
            <div className="w95-titlebar__controls">
              <button
                type="button"
                className="w95-titlebtn w95-bevel-out"
                aria-label="close"
                onClick={onCancel}
              >
                <CloseGlyph />
              </button>
            </div>
          </div>

          <form className="w95-body w95-mine-custom-body" onSubmit={handleSubmit}>
            <div className="w95-mine-custom-fields">
              <label className="w95-mine-custom-row">
                <span>{t('mine.customHeight')}</span>
                <input
                  ref={firstInputRef}
                  type="text"
                  inputMode="numeric"
                  className="w95-input w95-bevel-in w95-mine-custom-input"
                  value={heightText}
                  onChange={(e) => setHeightText(e.target.value)}
                />
              </label>

              <label className="w95-mine-custom-row">
                <span>{t('mine.customWidth')}</span>
                <input
                  type="text"
                  inputMode="numeric"
                  className="w95-input w95-bevel-in w95-mine-custom-input"
                  value={widthText}
                  onChange={(e) => setWidthText(e.target.value)}
                />
              </label>

              <label className="w95-mine-custom-row">
                <span>{t('mine.customMines')}</span>
                <input
                  type="text"
                  inputMode="numeric"
                  className="w95-input w95-bevel-in w95-mine-custom-input"
                  value={minesText}
                  onChange={(e) => setMinesText(e.target.value)}
                />
              </label>
            </div>

            <div className="w95-mine-custom-buttons">
              <Win95Button type="submit" className="w95-btn--default">
                {t('common.ok')}
              </Win95Button>
              <Win95Button type="button" onClick={onCancel}>
                {t('common.cancel')}
              </Win95Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
