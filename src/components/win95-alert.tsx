import { useEffect } from 'react'
import { playSound } from '../lib/sound-engine'
import { Win95Button } from './win95-button'
import { CloseGlyph } from './win95-window'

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
    <div className="w95-alert" role="presentation" onClick={onClose}>
      <div
        className="w95-alert__panel w95-window-frame"
        role="dialog"
        aria-labelledby="w95-alert-title"
        aria-describedby="w95-alert-msg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w95-window__inside">
          <div className="w95-titlebar">
            <div className="w95-titlebar__label" id="w95-alert-title">
              <span>{title}</span>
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
          <div className="w95-body">
            <div className="w95-alert__content">
              <AlertIcon type={type} />
              <p className="w95-alert__message" id="w95-alert-msg">
                {message}
              </p>
            </div>
            <div className="w95-alert__actions">
              <Win95Button className="w95-btn--default" onClick={onClose}>
                {okLabel}
              </Win95Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
