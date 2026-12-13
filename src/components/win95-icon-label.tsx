import { useLayoutEffect, useRef } from 'react'

type Props = {
  text: string
  className: string
}

/**
 * Mimics Win32 ListView `DrawText(..., DT_CALCRECT)`:
 * CSS `width: fit-content` expands to 100% width whenever text wraps to 2+ lines.
 * Measuring the wrapped line rects shrinks the highlight box tightly around the widest line.
 */
export function Win95IconLabel({ text, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return

    const measure = () => {
      el.style.width = ''
      const firstChild = el.firstChild
      if (!firstChild || firstChild.nodeType !== Node.TEXT_NODE) return

      const range = document.createRange()
      range.selectNodeContents(firstChild)
      const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0)
      if (rects.length <= 1) return

      const maxLineWidth = Math.max(...rects.map((r) => r.width))
      // Add horizontal padding (2px * 2) + border (1px * 2) + 1px safety so text never re-wraps
      el.style.width = `${Math.ceil(maxLineWidth) + 7}px`
    }

    measure()
    let cancelled = false
    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) measure()
      })
    }
    return () => {
      cancelled = true
    }
  }, [text])

  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  )
}
