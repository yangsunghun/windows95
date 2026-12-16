import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../i18n/use-i18n'
import { Win95Button } from './win95-button'
import { Win95Dialog } from './win95-dialog'

export type Win95RenameDialogProps = {
  initialName: string
  isFolder?: boolean
  iconSrc?: string
  onSubmit: (nextName: string) => void
  onCancel: () => void
}

export function Win95RenameDialog({
  initialName,
  isFolder = false,
  iconSrc,
  onSubmit,
  onCancel,
}: Win95RenameDialogProps) {
  const { t } = useI18n()
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState(initialName)

  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.focus()
    if (!isFolder) {
      const dotIdx = initialName.lastIndexOf('.')
      if (dotIdx > 0) {
        el.setSelectionRange(0, dotIdx)
        return
      }
    }
    el.select()
  }, [initialName, isFolder])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) return
    onSubmit(trimmed)
  }

  return createPortal(
    <Win95Dialog
      title={t('ctx.rename')}
      dialogClassName="w95-rename-dialog"
      onClose={onCancel}
    >
      <form className="w95-rename-dialog__form" onSubmit={handleSubmit}>
        <div className="w95-rename-dialog__row">
          {iconSrc ? (
            <img
              className="w95-rename-dialog__icon"
              src={iconSrc}
              alt=""
              width={32}
              height={32}
              draggable={false}
            />
          ) : null}
          <div className="w95-rename-dialog__field">
            <label htmlFor={inputId}>{t('explorer.renamePrompt')}</label>
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              className="w95-input w95-bevel-in"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              spellCheck={false}
            />
          </div>
        </div>
        <div className="w95-rename-dialog__actions">
          <Win95Button type="submit" className="w95-btn--default" disabled={!value.trim()}>
            {t('common.ok')}
          </Win95Button>
          <Win95Button onClick={onCancel}>{t('common.cancel')}</Win95Button>
        </div>
      </form>
    </Win95Dialog>,
    document.body,
  )
}
