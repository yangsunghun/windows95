import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'

export type Win95SelectOption<T extends string> = {
  value: T
  label: ReactNode
}

type Props<T extends string> = {
  id?: string
  'aria-label': string
  value: T
  options: readonly Win95SelectOption<T>[]
  onChange: (value: T) => void
  disabled?: boolean
  width?: number | string
  className?: string
  /** Max height of open list (React95 Storybook `default` uses 160). */
  menuMaxHeight?: number
}

const DEFAULT_MENU_MAX_HEIGHT = 160

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

/** React95 Select `default` — custom dropdown (not native `<select>`). */
export function Win95Select<T extends string>({
  id,
  'aria-label': ariaLabel,
  value,
  options,
  onChange,
  disabled = false,
  width = 180,
  className,
  menuMaxHeight = DEFAULT_MENU_MAX_HEIGHT,
}: Props<T>) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const selectRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const optionRefs = useRef<(HTMLLIElement | null)[]>([])

  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({})

  const menuId = useId()

  const selectedIndex = useMemo(
    () => Math.max(0, options.findIndex((opt) => opt.value === value)),
    [options, value],
  )

  const selectedOption = options[selectedIndex]

  const displayLabel = selectedOption?.label ?? ''

  const focusOption = useCallback((index: number) => {
    const menuEl = menuRef.current
    const optionEl = optionRefs.current[index]
    if (!menuEl || !optionEl) return

    const menuHeight = menuEl.clientHeight
    const scrollTop = menuEl.scrollTop
    const scrollEnd = scrollTop + menuHeight
    const optionTop = optionEl.offsetTop
    const optionBottom = optionTop + optionEl.offsetHeight

    if (optionTop < scrollTop) {
      menuEl.scrollTo(0, optionTop)
    } else if (optionBottom > scrollEnd) {
      menuEl.scrollTo(0, optionTop - menuHeight + optionEl.offsetHeight)
    }
    optionEl.focus({ preventScroll: true })
  }, [])

  const activateIndex = useCallback(
    (index: number, scroll?: boolean) => {
      const next = clamp(index, 0, options.length - 1)
      setActiveIndex(next)
      if (scroll) {
        requestAnimationFrame(() => focusOption(next))
      }
    },
    [focusOption, options.length],
  )

  const closeDropdown = useCallback((focusSelect: boolean) => {
    setOpen(false)
    if (focusSelect) {
      selectRef.current?.focus()
    }
  }, [])

  const openDropdown = useCallback(() => {
    setOpen(true)
    activateIndex(selectedIndex, true)
  }, [activateIndex, selectedIndex])

  const toggleDropdown = useCallback(() => {
    if (disabled) return
    if (open) {
      closeDropdown(false)
    } else {
      openDropdown()
    }
  }, [closeDropdown, disabled, open, openDropdown])

  const selectIndex = useCallback(
    (index: number) => {
      const opt = options[index]
      if (!opt || opt.value === value) return
      onChange(opt.value)
    },
    [onChange, options, value],
  )

  const selectActiveAndClose = useCallback(
    (focusSelect: boolean) => {
      selectIndex(activeIndex)
      closeDropdown(focusSelect)
    },
    [activeIndex, closeDropdown, selectIndex],
  )

  const updateMenuPosition = useCallback(() => {
    const el = wrapperRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    setMenuStyle({
      position: 'fixed',
      left: rect.left,
      top: rect.bottom,
      width: rect.width,
      maxHeight: menuMaxHeight,
      overflowY: 'auto',
      zIndex: 1500,
    })
  }, [menuMaxHeight])

  useLayoutEffect(() => {
    if (!open) return
    updateMenuPosition()
  }, [open, updateMenuPosition, width])

  useEffect(() => {
    if (!open) return
    const onReposition = () => updateMenuPosition()
    window.addEventListener('resize', onReposition)
    window.addEventListener('scroll', onReposition, true)
    return () => {
      window.removeEventListener('resize', onReposition)
      window.removeEventListener('scroll', onReposition, true)
    }
  }, [open, updateMenuPosition])

  useEffect(() => {
    if (!open) return
    const onOutsideMouseDown = (event: globalThis.MouseEvent) => {
      const target = event.target as Node
      if (!wrapperRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        event.preventDefault()
        closeDropdown(false)
      }
    }
    document.addEventListener('mousedown', onOutsideMouseDown)
    return () => document.removeEventListener('mousedown', onOutsideMouseDown)
  }, [closeDropdown, open])

  const handleInnerMouseDown = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (disabled || event.button !== 0) return
      event.preventDefault()
      selectRef.current?.focus()
      toggleDropdown()
    },
    [disabled, toggleDropdown],
  )

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement | HTMLUListElement>) => {
      if (disabled) return
      const { altKey, ctrlKey, metaKey, shiftKey, key } = event
      if (altKey || ctrlKey || metaKey) return

      switch (key) {
        case 'ArrowDown': {
          event.preventDefault()
          if (!open) openDropdown()
          else activateIndex(activeIndex + 1, true)
          break
        }
        case 'ArrowUp': {
          event.preventDefault()
          if (!open) openDropdown()
          else activateIndex(activeIndex - 1, true)
          break
        }
        case 'Home': {
          event.preventDefault()
          if (!open) openDropdown()
          else activateIndex(0, true)
          break
        }
        case 'End': {
          event.preventDefault()
          if (!open) openDropdown()
          else activateIndex(options.length - 1, true)
          break
        }
        case 'Enter': {
          if (!open) return
          event.preventDefault()
          selectActiveAndClose(true)
          break
        }
        case ' ': {
          event.preventDefault()
          if (open) selectActiveAndClose(true)
          else openDropdown()
          break
        }
        case 'Escape': {
          if (!open) return
          event.preventDefault()
          closeDropdown(true)
          break
        }
        case 'Tab': {
          if (!open) return
          if (!shiftKey) event.preventDefault()
          selectActiveAndClose(!shiftKey)
          break
        }
        default:
          break
      }
    },
    [
      activateIndex,
      activeIndex,
      closeDropdown,
      disabled,
      open,
      openDropdown,
      options.length,
      selectActiveAndClose,
    ],
  )

  const wrapperClass = [
    'w95-select',
    disabled ? 'w95-select--disabled' : '',
    open ? 'w95-select--open' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      ref={wrapperRef}
      className={wrapperClass}
      style={{ width: typeof width === 'number' ? `${width}px` : width }}
    >
      <div
        id={id}
        ref={selectRef}
        className="w95-select__inner"
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-owns={open ? menuId : undefined}
        onMouseDown={handleInnerMouseDown}
        onKeyDown={handleKeyDown}
      >
        <div className="w95-select__content">{displayLabel}</div>
        <div className="w95-select__dropdown" aria-hidden="true" />
      </div>

      {open && !disabled
        ? createPortal(
            <ul
              ref={menuRef}
              id={menuId}
              className="w95-select__menu"
              role="listbox"
              tabIndex={-1}
              style={menuStyle}
              onKeyDown={handleKeyDown}
            >
              {options.map((opt, index) => {
                const active = index === activeIndex
                const selected = opt.value === value
                return (
                  <li
                    key={opt.value}
                    ref={(el) => {
                      optionRefs.current[index] = el
                    }}
                    className={`w95-select__menu-item${active ? ' w95-select__menu-item--active' : ''}`}
                    role="option"
                    aria-selected={selected}
                    tabIndex={active ? 0 : -1}
                    onMouseEnter={() => activateIndex(index)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      selectIndex(index)
                      closeDropdown(true)
                    }}
                  >
                    {opt.label}
                  </li>
                )
              })}
            </ul>,
            document.body,
          )
        : null}
    </div>
  )
}