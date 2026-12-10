const SHOW_WELCOME_KEY = 'w95-show-welcome'

export function readShowWelcomeOnStart(): boolean {
  try {
    const value = window.localStorage.getItem(SHOW_WELCOME_KEY)
    if (value === 'false') return false
  } catch {
    // ignore storage errors
  }
  return true
}

export function writeShowWelcomeOnStart(show: boolean): void {
  try {
    window.localStorage.setItem(SHOW_WELCOME_KEY, String(show))
  } catch {
    // ignore storage errors
  }
}
