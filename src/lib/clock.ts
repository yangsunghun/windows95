export const DateTime = {
  now: () => new Date(),
}

export function formatTaskbarTime(date: Date): string {
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}