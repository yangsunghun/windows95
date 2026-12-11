import type { ReactNode } from 'react'

export type Win95ListboxOption<T extends string> = {
  value: T
  label: ReactNode
}

type Props<T extends string> = {
  id?: string
  'aria-label': string
  value: T
  options: readonly Win95ListboxOption<T>[]
  onChange: (value: T) => void
  onDoubleClick?: (value: T) => void
  className?: string
  itemClassName?: string
}

/** Win95-style list box (native `<select size>` renders poorly when themed on Windows). */
export function Win95Listbox<T extends string>({
  id,
  'aria-label': ariaLabel,
  value,
  options,
  onChange,
  onDoubleClick,
  className,
  itemClassName,
}: Props<T>) {
  const listClasses = ['w95-listbox', className ?? ''].filter(Boolean).join(' ')

  return (
    <div
      id={id}
      className={listClasses}
      role="listbox"
      aria-label={ariaLabel}
      aria-activedescendant={value ? `w95-lb-${id ?? ariaLabel}-${value}` : undefined}
    >
      {options.map((opt) => {
        const active = value === opt.value
        const rowClasses = [
          'w95-listbox__item',
          active ? 'w95-listbox__item--active' : '',
          itemClassName ?? '',
        ]
          .filter(Boolean)
          .join(' ')

        return (
          <button
            key={opt.value}
            id={`w95-lb-${id ?? ariaLabel}-${opt.value}`}
            type="button"
            role="option"
            aria-selected={active}
            className={rowClasses}
            onClick={() => onChange(opt.value)}
            onDoubleClick={onDoubleClick ? () => onDoubleClick(opt.value) : undefined}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
