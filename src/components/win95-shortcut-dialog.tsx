import { useEffect } from 'react'
import { useI18n } from '../i18n/use-i18n'
import { playSound } from '../lib/sound-engine'
import { Win95Button } from './win95-button'
import { Win95Dialog } from './win95-dialog'

/** Authentic Win95 11x11 bottom-left shortcut overlay badge (white box + black curved arrow) */
export function Win95ShortcutBadge() {
  return (
    <svg
      className="w95-shortcut-badge"
      width="11"
      height="11"
      viewBox="0 0 11 11"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="11" height="11" fill="#000000" />
      <rect x="1" y="1" width="9" height="9" fill="#ffffff" />
      <rect x="3" y="2" width="5" height="1" fill="#000000" />
      <rect x="5" y="3" width="3" height="1" fill="#000000" />
      <rect x="4" y="4" width="4" height="1" fill="#000000" />
      <rect x="3" y="5" width="3" height="1" fill="#000000" />
      <rect x="7" y="5" width="1" height="2" fill="#000000" />
      <rect x="2" y="6" width="3" height="1" fill="#000000" />
      <rect x="2" y="7" width="2" height="1" fill="#000000" />
      <rect x="2" y="8" width="1" height="1" fill="#000000" />
    </svg>
  )
}

/** Authentic Win95 MB_ICONQUESTION 32x32 speech-bubble question mark */
function QuestionBalloonIcon() {
  return (
    <svg
      className="w95-alert-icon"
      width="32"
      height="32"
      viewBox="0 0 32 32"
      role="img"
      aria-label="Question"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M18 4 C10.8 4 5 9 5 15.2 C5 18.6 6.8 21.7 9.7 23.7 L8 29.5 L15 26.2 C16 26.3 17 26.4 18 26.4 C25.2 26.4 31 21.4 31 15.2 C31 9 25.2 4 18 4 Z"
        fill="#808080"
      />
      <path
        d="M16 2 C8.8 2 3 7 3 13.2 C3 16.6 4.8 19.7 7.7 21.7 L6 27.5 L13 24.2 C14 24.3 15 24.4 16 24.4 C23.2 24.4 29 19.4 29 13.2 C29 7 23.2 2 16 2 Z"
        fill="#ffffff"
        stroke="#000000"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M11 10.5 C11 7.8 13.1 6.2 16.1 6.2 C19.1 6.2 21.2 7.8 21.2 10.2 C21.2 12.2 19.9 13.4 18.4 14.3 C17.4 14.9 17.1 15.5 17.1 16.8 H14.5 C14.5 14.8 15.1 13.8 16.5 12.9 C17.6 12.2 18.3 11.4 18.3 10.3 C18.3 9.1 17.4 8.4 16.1 8.4 C14.7 8.4 13.8 9.2 13.7 10.5 Z"
        fill="#0000ff"
      />
      <rect x="14.4" y="18.6" width="2.9" height="2.9" fill="#0000ff" />
    </svg>
  )
}

type Props = {
  onConfirm: () => void
  onCancel: () => void
}

export function Win95ShortcutDialog({ onConfirm, onCancel }: Props) {
  const { t } = useI18n()

  useEffect(() => {
    playSound('ding')
  }, [])

  return (
    <Win95Dialog
      title={t('shortcut.dialogTitle')}
      titleId="w95-shortcut-title"
      ariaDescribedBy="w95-shortcut-msg"
      dialogClassName="w95-alert__panel"
      onClose={onCancel}
    >
      <div className="w95-alert__content">
        <QuestionBalloonIcon />
        <p className="w95-alert__message" id="w95-shortcut-msg" style={{ whiteSpace: 'pre-line' }}>
          {t('shortcut.cannotMoveMessage')}
        </p>
      </div>
      <div className="w95-alert__actions">
        <Win95Button className="w95-btn--default" autoFocus onClick={onConfirm}>
          {t('common.yes')}
        </Win95Button>
        <Win95Button onClick={onCancel}>{t('common.no')}</Win95Button>
      </div>
    </Win95Dialog>
  )
}
