import { useEffect, useId, type ReactNode } from 'react'
import { CloseGlyph } from './win95-window'

export type Win95DialogProps = {
  open?: boolean
  title: string
  titleId?: string
  ariaDescribedBy?: string
  backdrop?: 'transparent' | 'dither'
  showCloseButton?: boolean
  closeOnBackdrop?: boolean
  closeOnEscape?: boolean
  onClose?: () => void
  dialogClassName?: string
  bodyClassName?: string
  children: ReactNode
}

export function Win95Dialog({
  open = true,
  title,
  titleId,
  ariaDescribedBy,
  backdrop = 'transparent',
  showCloseButton = true,
  closeOnBackdrop = true,
  closeOnEscape = true,
  onClose,
  dialogClassName,
  bodyClassName,
  children,
}: Win95DialogProps) {
  const generatedId = useId()
  const resolvedTitleId = titleId ?? generatedId

  useEffect(() => {
    if (!open || !closeOnEscape || !onClose) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, closeOnEscape, onClose])

  if (!open) return null

  const backdropClasses = [
    'w95-dialog-backdrop',
    backdrop === 'dither' ? 'w95-dialog-backdrop--dither' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const panelClasses = ['w95-dialog', 'w95-window-frame', dialogClassName ?? '']
    .filter(Boolean)
    .join(' ')

  const innerBodyClasses = ['w95-body', bodyClassName ?? ''].filter(Boolean).join(' ')

  return (
    <div
      className={backdropClasses}
      role="presentation"
      onMouseDown={closeOnBackdrop && onClose ? onClose : undefined}
    >
      <div
        className={panelClasses}
        role="dialog"
        aria-modal="true"
        aria-labelledby={resolvedTitleId}
        aria-describedby={ariaDescribedBy}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="w95-window__inside">
          <div className="w95-titlebar">
            <div className="w95-titlebar__label" id={resolvedTitleId}>
              <span>{title}</span>
            </div>
            {showCloseButton && onClose ? (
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
            ) : null}
          </div>

          <div className={innerBodyClasses}>{children}</div>
        </div>
      </div>
    </div>
  )
}
