import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode
}

export function Win95Button({ children, className = '', ...rest }: Props) {
  return (
    <button type="button" className={`w95-btn w95-bevel-out ${className}`.trim()} {...rest}>
      {children}
    </button>
  )
}