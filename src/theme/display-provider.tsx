import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ScreensaverOverlay } from '../components/screensaver-overlay'
import {
  applyDisplaySettingsToDocument,
  loadDisplaySettings,
  saveDisplaySettings,
  type DisplaySettings,
  type ScreensaverId,
} from './display-settings'
import { DisplayContext } from './display-context'

type Props = {
  children: ReactNode
}

export function DisplayProvider({ children }: Props) {
  const [sessionActive, setSessionActive] = useState(true)
  const [settings, setSettings] = useState<DisplaySettings>(() => loadDisplaySettings())
  const [screensaverActive, setScreensaverActive] = useState(false)
  const [screensaverPreview, setScreensaverPreview] = useState<ScreensaverId | null>(null)
  const lastActivityRef = useRef(0)

  useEffect(() => {
    lastActivityRef.current = Date.now()
  }, [])

  useEffect(() => {
    applyDisplaySettingsToDocument(settings)
    saveDisplaySettings(settings)
  }, [settings])

  const commitSettings = useCallback((next: DisplaySettings) => {
    setSettings(next)
  }, [])

  const notifyUserActivity = useCallback(() => {
    lastActivityRef.current = Date.now()
    if (screensaverActive) setScreensaverActive(false)
    if (screensaverPreview) setScreensaverPreview(null)
  }, [screensaverActive, screensaverPreview])

  const dismissScreensaver = useCallback(() => {
    setScreensaverActive(false)
    setScreensaverPreview(null)
    lastActivityRef.current = Date.now()
  }, [])

  const previewScreensaver = useCallback((id: ScreensaverId) => {
    if (id === 'none') return
    setScreensaverPreview(id)
  }, [])

  useEffect(() => {
    if (!sessionActive) return
    if (settings.screensaver === 'none') return

    const tick = window.setInterval(() => {
      if (screensaverPreview) return
      if (lastActivityRef.current === 0) {
        lastActivityRef.current = Date.now()
        return
      }
      const idleMs = Date.now() - lastActivityRef.current
      if (idleMs >= settings.screensaverTimeoutSec * 1000) {
        setScreensaverActive(true)
      }
    }, 1000)

    return () => window.clearInterval(tick)
  }, [sessionActive, settings.screensaver, settings.screensaverTimeoutSec, screensaverPreview])

  const activeSaver = screensaverPreview ?? (screensaverActive ? settings.screensaver : null)

  const value = useMemo(
    () => ({
      settings,
      commitSettings,
      screensaverActive,
      screensaverPreview,
      dismissScreensaver,
      previewScreensaver,
      notifyUserActivity,
      setSessionActive,
    }),
    [
      settings,
      commitSettings,
      screensaverActive,
      screensaverPreview,
      dismissScreensaver,
      previewScreensaver,
      notifyUserActivity,
    ],
  )

  return (
    <DisplayContext.Provider value={value}>
      {children}
      {activeSaver && activeSaver !== 'none' ? (
        <ScreensaverOverlay saverId={activeSaver} onDismiss={dismissScreensaver} />
      ) : null}
    </DisplayContext.Provider>
  )
}