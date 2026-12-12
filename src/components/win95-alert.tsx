import { useEffect } from 'react'
import { playSound } from '../lib/sound-engine'
import { Win95Button } from './win95-button'
import { Win95Dialog } from './win95-dialog'

type AlertType = 'error' | 'warning' | 'info'

function AlertIcon({ type }: { type: AlertType }) {
  if (type === 'info') {
    return (
      <svg
        className="w95-alert-icon"
        viewBox="0 0 32 32"
        role="img"
        aria-label="Information"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="17" cy="17" r="13" fill="#808080" />
        <circle cx="15" cy="15" r="13" fill="#ffffff" stroke="#000000" strokeWidth="1.5" />
        <rect x="13" y="8" width="4" height="4" fill="#000080" />
        <rect x="13" y="14" width="4" height="9" fill="#000080" />
      </svg>
    )
  }

  if (type === 'warning') {
    return (
      <svg
        className="w95-alert-icon"
        viewBox="0 0 32 32"
        role="img"
        aria-label="Warning"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M17 4 L30 28 H4 Z" fill="#808080" />
        <path d="M15 3 L28 27 H2 Z" fill="#ffff00" stroke="#000000" strokeWidth="1.5" />
        <rect x="13.5" y="11" width="3" height="9" fill="#000000" />
        <rect x="13.5" y="22" width="3" height="3" fill="#000000" />
      </svg>
    )
  }

  return (
    <svg
      className="w95-alert-icon"
      viewBox="0 0 32 32"
      role="img"
      aria-label="Error"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="17" cy="17" r="13" fill="#808080" />
      <circle cx="15" cy="15" r="13" fill="#ff0000" stroke="#000000" strokeWidth="1.5" />
      <path d="M10 10 L20 20 M20 10 L10 20" stroke="#ffffff" strokeWidth="3.5" />
    </svg>
  )
}

type Props = {
  title: string
  message: string
  type?: AlertType
  okLabel?: string
  onClose: () => void
}

export function Win95Alert({ title, message, type = 'error', okLabel = 'OK', onClose }: Props) {
  useEffect(() => {
    playSound(type === 'error' ? 'chord' : 'ding')
  }, [type])

  return (
    <Win95Dialog
      title={title}
      titleId="w95-alert-title"
      ariaDescribedBy="w95-alert-msg"
      dialogClassName="w95-alert__panel"
      onClose={onClose}
    >
      <div className="w95-alert__content">
        <AlertIcon type={type} />
        <p className="w95-alert__message" id="w95-alert-msg">
          {message}
        </p>
      </div>
      <div className="w95-alert__actions">
        <Win95Button className="w95-btn--default" autoFocus onClick={onClose}>
          {okLabel}
        </Win95Button>
      </div>
    </Win95Dialog>
  )
}
