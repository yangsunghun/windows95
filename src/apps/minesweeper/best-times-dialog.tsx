import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Win95Button } from '../../components/win95-button'
import { CloseGlyph } from '../../components/win95-window'
import { useI18n } from '../../i18n/use-i18n'
import type { PresetDifficulty } from './engine'
import type { BestTimesRecords } from './records'

type BestTimesDialogProps = {
  records: BestTimesRecords
  onReset: () => void
  onClose: () => void
}

export function BestTimesDialog({ records, onReset, onClose }: BestTimesDialogProps) {
  const { t } = useI18n()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const rows: { key: PresetDifficulty; label: string }[] = [
    { key: 'beginner', label: t('mine.bestBeginner') },
    { key: 'intermediate', label: t('mine.bestIntermediate') },
    { key: 'expert', label: t('mine.bestExpert') },
  ]

  return (
    <div className="w95-mine-modal" role="presentation" onMouseDown={onClose}>
      <div
        className="w95-mine-dialog w95-mine-dialog--best w95-window-frame"
        role="dialog"
        aria-modal="true"
        aria-labelledby="w95-mine-best-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="w95-window__inside">
          <div className="w95-titlebar">
            <div className="w95-titlebar__label" id="w95-mine-best-title">
              <span>{t('mine.bestTimesTitle')}</span>
            </div>
            <div className="w95-titlebar__controls">
              <button
                type="button"
                className="w95-titlebtn w95-bevel-out"
                aria-label="close"
                onClick={onClose}
              >
                <CloseGlyph />
              </button>
            </div>
          </div>

          <div className="w95-body w95-mine-dialog__body">
            <div className="w95-mine-best-table">
              {rows.map(({ key, label }) => {
                const rec = records[key]
                const displayName = rec.name.trim() || t('mine.anonymous')
                return (
                  <div key={key} className="w95-mine-best-row">
                    <span className="w95-mine-best-level">{label}</span>
                    <span className="w95-mine-best-time">
                      {t('mine.secondsUnit', { seconds: rec.seconds })}
                    </span>
                    <span className="w95-mine-best-name">{displayName}</span>
                  </div>
                )
              })}
            </div>

            <div className="w95-mine-dialog__actions">
              <Win95Button onClick={onReset}>{t('mine.resetScores')}</Win95Button>
              <Win95Button className="w95-btn--default" onClick={onClose}>
                {t('common.ok')}
              </Win95Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

type NewRecordDialogProps = {
  difficulty: PresetDifficulty
  onSubmit: (name: string) => void
}

export function NewRecordDialog({ difficulty, onSubmit }: NewRecordDialogProps) {
  const { t } = useI18n()
  const [name, setName] = useState(() => t('mine.anonymous'))
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    input.focus()
    input.select()
  }, [])

  const levelLabel =
    difficulty === 'beginner'
      ? t('mine.levelBeginner')
      : difficulty === 'intermediate'
        ? t('mine.levelIntermediate')
        : t('mine.levelExpert')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit(name.trim() || t('mine.anonymous'))
  }

  return (
    <div className="w95-mine-modal" role="presentation">
      <div
        className="w95-mine-dialog w95-mine-dialog--record w95-window-frame"
        role="dialog"
        aria-modal="true"
        aria-labelledby="w95-mine-record-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="w95-window__inside">
          <div className="w95-titlebar">
            <div className="w95-titlebar__label" id="w95-mine-record-title">
              <span>{t('mine.newRecordTitle')}</span>
            </div>
          </div>

          <form className="w95-body w95-mine-dialog__body" onSubmit={handleSubmit}>
            <p className="w95-mine-record-prompt">
              {t('mine.newRecordPrompt', { level: levelLabel })}
            </p>
            <input
              ref={inputRef}
              type="text"
              className="w95-input w95-bevel-in w95-mine-record-input"
              maxLength={32}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div className="w95-mine-dialog__actions w95-mine-dialog__actions--center">
              <Win95Button type="submit" className="w95-btn--default">
                {t('common.ok')}
              </Win95Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
