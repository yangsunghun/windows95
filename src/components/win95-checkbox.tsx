import type { ReactNode } from 'react'

export type Win95CheckboxProps = {
  checked?: boolean
  disabled?: boolean
  onChange?: (checked: boolean) => void
  className?: string
  children?: ReactNode
  'aria-label'?: string
}

export function Win95Checkbox({
  checked,
  disabled = false,
  onChange,
  className,
  children,
  'aria-label': ariaLabel,
}: Win95CheckboxProps) {
  const classes = ['w95-checkbox', className ?? ''].filter(Boolean).join(' ')
  return (
    <label className={classes}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
      />
      {children !== undefined ? <span>{children}</span> : null}
    </label>
  )
}
