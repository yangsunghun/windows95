import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/use-i18n'
import { Win95Button } from './win95-button'
import { Win95Dialog } from './win95-dialog'
import { Win95Radio } from './win95-radio'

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
      if (e.key === 'Enter') {
        e.preventDefault()
        onConfirm(selected)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onConfirm, selected])

  return (
    <Win95Dialog
      open={open}
      title={t('shell.shutDownTitle')}
      titleId="w95-shutdown-title"
      backdrop="dither"
      dialogClassName="w95-shutdown-dialog"
      bodyClassName="w95-shutdown-dialog__body"
      onClose={onCancel}
    >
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

          <Win95Radio
            name="w95-shutdown-mode"
            checked={selected === 'shutdown'}
            onChange={() => setSelected('shutdown')}
          >
            {t('shutdown.optShutDown')}
          </Win95Radio>

          <Win95Radio
            name="w95-shutdown-mode"
            checked={selected === 'restart'}
            onChange={() => setSelected('restart')}
          >
            {t('shutdown.optRestart')}
          </Win95Radio>

          <Win95Radio
            name="w95-shutdown-mode"
            checked={selected === 'msdos'}
            onChange={() => setSelected('msdos')}
          >
            {t('shutdown.optMsDos')}
          </Win95Radio>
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
    </Win95Dialog>
  )
}
