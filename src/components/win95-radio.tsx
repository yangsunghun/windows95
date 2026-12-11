import type { ReactNode } from 'react'

export type Win95RadioProps = {
  name: string
  value?: string
  checked: boolean
  disabled?: boolean
  onChange: () => void
  className?: string
  children: ReactNode
}

export function Win95Radio({
  name,
  value,
  checked,
  disabled = false,
  onChange,
  className,
  children,
}: Win95RadioProps) {
  const classes = ['w95-radio', className ?? ''].filter(Boolean).join(' ')
  return (
    <label className={classes}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
      />
      <span>{children}</span>
    </label>
  )
}
