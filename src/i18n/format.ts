import type { Locale } from './types'

export function formatLocalizedTime(date: Date, locale: Locale): string {
  return date.toLocaleTimeString(locale === 'ko' ? 'ko-KR' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatLocalizedDate(date: Date, locale: Locale): string {
  return date.toLocaleDateString(locale === 'ko' ? 'ko-KR' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })
}
