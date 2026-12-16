import { memo, useEffect, useState } from 'react'
import { formatLocalizedTime } from '../i18n/format'
import { DateTime } from '../lib/clock'

type Props = {
  locale: 'en' | 'ko'
  title: string
  onDoubleClick: () => void
}

export const TaskbarClock = memo(function TaskbarClock({ locale, title, onDoubleClick }: Props) {
  const [now, setNow] = useState(() => DateTime.now())

  useEffect(() => {
    const id = window.setInterval(() => {
      const next = DateTime.now()
      setNow((prev) =>
        prev.getHours() === next.getHours() && prev.getMinutes() === next.getMinutes()
          ? prev
          : next,
      )
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  const clock = formatLocalizedTime(now, locale)

  return (
    <button
      type="button"
      className="w95-clock-btn"
      title={title}
      onDoubleClick={onDoubleClick}
    >
      <span className="w95-clock">{clock}</span>
    </button>
  )
})
