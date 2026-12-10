import { useEffect, useRef } from 'react'
import { useI18n } from '../i18n/use-i18n'
import {
  playSound,
  setAudioMuted,
  setAudioVolume,
  useAudioSettings,
} from '../lib/sound-engine'

type Props = {
  open: boolean
  onClose: () => void
}

export function VolumePopover({ open, onClose }: Props) {
  const { t } = useI18n()
  const { volume, muted } = useAudioSettings()
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handleDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('mousedown', handleDown)
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('mousedown', handleDown)
      window.removeEventListener('keydown', handleKey)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      ref={wrapRef}
      className="w95-volume-popover w95-window-frame"
      role="dialog"
      aria-label={t('tray.volume')}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="w95-volume-popover__title">{t('tray.volume')}</div>

      <div className="w95-volume-popover__slider-area">
        <div className="w95-volume-popover__ticks" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={muted ? 0 : volume}
          aria-label={t('tray.volume')}
          className="w95-volume-popover__range"
          onChange={(e) => {
            const next = Number(e.target.value)
            if (muted && next > 0) setAudioMuted(false)
            setAudioVolume(next)
          }}
          onPointerUp={() => playSound('ding')}
          onKeyUp={() => playSound('ding')}
        />
        <div className="w95-volume-popover__ticks" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>

      <div className="w95-volume-popover__pct">{muted ? '0%' : `${volume}%`}</div>

      <label className="w95-volume-popover__mute">
        <input
          type="checkbox"
          checked={muted}
          onChange={(e) => {
            const nextMuted = e.target.checked
            setAudioMuted(nextMuted)
            if (!nextMuted) playSound('ding')
          }}
        />
        <span>{t('tray.mute')}</span>
      </label>
    </div>
  )
}
