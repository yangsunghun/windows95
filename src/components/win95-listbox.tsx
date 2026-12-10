import type { ReactNode } from 'react'

type Option<T extends string> = {
  value: T
  label: ReactNode
}

type Props<T extends string> = {
  id?: string
  'aria-label': string
  value: T
  options: readonly Option<T>[]
  onChange: (value: T) => void
  className?: string
}

/** Win95-style list box (native `<select size>` renders poorly when themed on Windows). */
export function Win95Listbox<T extends string>({
  id,
  'aria-label': ariaLabel,
  value,
  options,
  onChange,
  className,
}: Props<T>) {
  return (
    <div
      id={id}
      className={className ?? 'w95-display-list w95-display-listbox'}
      role="listbox"
      aria-label={ariaLabel}
      aria-activedescendant={value ? `w95-lb-${id ?? ariaLabel}-${value}` : undefined}
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          id={`w95-lb-${id ?? ariaLabel}-${opt.value}`}
          type="button"
          role="option"
          aria-selected={value === opt.value}
          className={`w95-display-list__item${value === opt.value ? ' w95-display-list__item--active' : ''}`}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}