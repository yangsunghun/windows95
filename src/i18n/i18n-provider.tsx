import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { I18nContext } from './i18n-context'
import { TRANSLATIONS, type TranslationKey } from './translations'
import type { Locale } from './types'

const STORAGE_KEY = 'w95-locale'

function readInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'ko') return saved
  } catch {
    // ignore storage errors
  }
  return 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale)

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore storage errors
    }
  }, [])

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      let text: string =
        TRANSLATIONS[locale][key] ?? TRANSLATIONS.en[key] ?? String(key)
      if (import.meta.env.DEV && TRANSLATIONS[locale][key] == null) {
        console.warn(`[i18n] missing ${locale} string for "${key}"`)
      }
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replace(`{${k}}`, String(v))
        }
      }
      return text
    },
    [locale],
  )

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = TRANSLATIONS[locale]['shell.pageTitle']
  }, [locale])

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
