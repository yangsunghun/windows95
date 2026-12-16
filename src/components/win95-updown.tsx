export type Win95UpDownProps = {
  value: string | number
  readOnly?: boolean
  disabled?: boolean
  onChangeText?: (raw: string) => void
  onIncrement: () => void
  onDecrement: () => void
  canIncrement?: boolean
  canDecrement?: boolean
  'aria-label': string
  increaseLabel?: string
  decreaseLabel?: string
  className?: string
  inputClassName?: string
}

export function Win95UpDown({
  value,
  readOnly = true,
  disabled = false,
  onChangeText,
  onIncrement,
  onDecrement,
  canIncrement = true,
  canDecrement = true,
  'aria-label': ariaLabel,
  increaseLabel = 'Increase',
  decreaseLabel = 'Decrease',
  className,
  inputClassName,
}: Win95UpDownProps) {
  const rootClasses = ['w95-updown', disabled ? 'w95-updown--disabled' : '', className ?? '']
    .filter(Boolean)
    .join(' ')
  const inputClasses = ['w95-updown__value', inputClassName ?? ''].filter(Boolean).join(' ')

  return (
    <span className={rootClasses}>
      <input
        type="text"
        inputMode="numeric"
        className={inputClasses}
        readOnly={readOnly}
        disabled={disabled}
        value={value}
        aria-label={ariaLabel}
        onChange={onChangeText ? (e) => onChangeText(e.target.value) : undefined}
        onKeyDown={(e) => {
          if (disabled) return
          if (e.key === 'ArrowUp') {
            e.preventDefault()
            if (canIncrement) onIncrement()
          } else if (e.key === 'ArrowDown') {
            e.preventDefault()
            if (canDecrement) onDecrement()
          }
        }}
      />
      <span className="w95-updown__spin">
        <button
          type="button"
          aria-label={increaseLabel}
          disabled={disabled || !canIncrement}
          onClick={onIncrement}
        />
        <button
          type="button"
          aria-label={decreaseLabel}
          disabled={disabled || !canDecrement}
          onClick={onDecrement}
        />
      </span>
    </span>
  )
}
