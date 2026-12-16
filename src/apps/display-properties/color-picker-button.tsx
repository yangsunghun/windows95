import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../../i18n/use-i18n'
import { WIN95_APPEARANCE_PALETTE } from '../../theme/display-settings'

type Props = {
  value: string
  disabled?: boolean
  'aria-label': string
  onChange: (hex: string) => void
}

function DropdownCaret() {
  return (
    <svg width="7" height="4" viewBox="0 0 7 4" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="currentColor" d="M0 0h7v1H0V0zM1 1h5v1H1V1zM2 2h3v1H2V2zM3 3h1v1H3V3z" />
    </svg>
  )
}

export function ColorPickerButton({ value, disabled = false, 'aria-label': ariaLabel, onChange }: Props) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState<{ left: number; top: number }>({ left: 0, top: 0 })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const nativeInputRef = useRef<HTMLInputElement>(null)

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return
    const btnRect = buttonRef.current.getBoundingClientRect()
    const popW = popupRef.current?.offsetWidth ?? 98
    const popH = popupRef.current?.offsetHeight ?? 148
    const left = Math.max(4, Math.min(btnRect.left, window.innerWidth - popW - 4))
    const spaceBelow = window.innerHeight - 28 - btnRect.bottom
    const top =
      spaceBelow >= popH + 4
        ? Math.round(btnRect.bottom + 1)
        : Math.max(4, Math.round(btnRect.top - popH - 1))
    setCoords({ left: Math.round(left), top })
  }, [open])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null
      if (!target) return
      if (buttonRef.current?.contains(target)) return
      if (popupRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
      }
    }
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [open])

  const normalized = value.toLowerCase()

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`w95-color-btn w95-bevel-out${open ? ' w95-color-btn--open' : ''}`}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev)
        }}
      >
        <span
          className="w95-color-btn__swatch"
          style={disabled ? undefined : { backgroundColor: value }}
        />
        <span className="w95-color-btn__sep" aria-hidden="true" />
        <span className="w95-color-btn__caret">
          <DropdownCaret />
        </span>
      </button>

      <input
        ref={nativeInputRef}
        type="color"
        className="w95-sr-only"
        value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#008080'}
        onChange={(e) => {
          onChange(e.target.value)
        }}
        tabIndex={-1}
        aria-hidden="true"
      />

      {open && !disabled
        ? createPortal(
            <div
              ref={popupRef}
              className="w95-color-popup w95-window-frame"
              style={{ left: coords.left, top: coords.top }}
              role="listbox"
              aria-label={ariaLabel}
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div className="w95-color-popup__grid">
                {WIN95_APPEARANCE_PALETTE.map((hex) => {
                  const selected = hex.toLowerCase() === normalized
                  return (
                    <button
                      key={hex}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      aria-label={hex}
                      className={`w95-color-popup__cell${selected ? ' w95-color-popup__cell--selected' : ''}`}
                      style={{ backgroundColor: hex }}
                      onClick={() => {
                        onChange(hex)
                        setOpen(false)
                      }}
                    />
                  )
                })}
              </div>
              <div className="w95-color-popup__divider" aria-hidden="true" />
              <button
                type="button"
                className="w95-color-popup__other w95-bevel-out"
                onClick={() => {
                  setOpen(false)
                  nativeInputRef.current?.click()
                }}
              >
                {t('display.appr.otherColor')}
              </button>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
