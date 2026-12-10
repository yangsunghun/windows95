import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/use-i18n'
import { Win95Button } from './win95-button'
import { CloseGlyph } from './win95-window'

export type ShutDownAction = 'shutdown' | 'restart' | 'msdos'

type Props = {
  open: boolean
  onConfirm: (action: ShutDownAction) => void
  onCancel: () => void
  onHelp: () => void
}

export function ShutdownDialog({ open, onConfirm, onCancel, onHelp }: Props) {
  const { t } = useI18n()
  const [selected, setSelected] = useState<ShutDownAction>('shutdown')

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCancel()
      } else if (e.key === 'Enter') {
        e.preventDefault()
        onConfirm(selected)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onCancel, onConfirm, selected])

  if (!open) return null

  return (
    <div className="w95-shutdown-backdrop" role="presentation" onMouseDown={onCancel}>
      <div
        className="w95-shutdown-dialog w95-window-frame"
        role="dialog"
        aria-modal="true"
        aria-labelledby="w95-shutdown-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="w95-window__inside">
          <div className="w95-titlebar">
            <div className="w95-titlebar__label" id="w95-shutdown-title">
              <span>{t('shell.shutDownTitle')}</span>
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

          <div className="w95-body w95-shutdown-dialog__body">
            <div className="w95-shutdown-dialog__main">
              <img
                src="/icons/shut-down.png"
                alt=""
                width={32}
                height={32}
                draggable={false}
                className="w95-shutdown-dialog__icon"
              />
              <div className="w95-shutdown-dialog__options">
                <p className="w95-shutdown-dialog__prompt">{t('shutdown.prompt')}</p>

                <label className="w95-radio">
                  <input
                    type="radio"
                    name="w95-shutdown-mode"
                    checked={selected === 'shutdown'}
                    onChange={() => setSelected('shutdown')}
                  />
                  <span>{t('shutdown.optShutDown')}</span>
                </label>

                <label className="w95-radio">
                  <input
                    type="radio"
                    name="w95-shutdown-mode"
                    checked={selected === 'restart'}
                    onChange={() => setSelected('restart')}
                  />
                  <span>{t('shutdown.optRestart')}</span>
                </label>

                <label className="w95-radio">
                  <input
                    type="radio"
                    name="w95-shutdown-mode"
                    checked={selected === 'msdos'}
                    onChange={() => setSelected('msdos')}
                  />
                  <span>{t('shutdown.optMsDos')}</span>
                </label>
              </div>
            </div>

            <div className="w95-shutdown-dialog__actions">
              <Win95Button
                className="w95-btn--default"
                onClick={() => onConfirm(selected)}
              >
                {t('common.yes')}
              </Win95Button>
              <Win95Button onClick={onCancel}>{t('common.no')}</Win95Button>
              <Win95Button onClick={onHelp}>{t('start.help')}</Win95Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
