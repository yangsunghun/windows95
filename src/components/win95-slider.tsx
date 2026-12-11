import type { InputHTMLAttributes } from 'react'

export type Win95SliderProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> & {
  value: number
  min: number
  max: number
  step?: number
  orientation?: 'horizontal' | 'vertical'
  onChange: (value: number) => void
}

export function Win95Slider({
  value,
  min,
  max,
  step = 1,
  orientation = 'horizontal',
  className,
  onChange,
  ...rest
}: Win95SliderProps) {
  const classes = [
    'w95-trackbar',
    orientation === 'vertical' ? 'w95-trackbar--vertical' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <input
      {...rest}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      className={classes}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  )
}
