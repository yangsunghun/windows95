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
  const saverShownAtRef = useRef(0)
  const screensaverActiveRef = useRef(false)
  const screensaverPreviewRef = useRef<ScreensaverId | null>(null)

  useEffect(() => {
    lastActivityRef.current = Date.now()
  }, [])

  useEffect(() => {
    screensaverActiveRef.current = screensaverActive
  }, [screensaverActive])

  useEffect(() => {
    screensaverPreviewRef.current = screensaverPreview
  }, [screensaverPreview])

  useEffect(() => {
    applyDisplaySettingsToDocument(settings)
    saveDisplaySettings(settings)
  }, [settings])

  const commitSettings = useCallback((next: DisplaySettings) => {
    lastActivityRef.current = Date.now()
    setSettings(next)
  }, [])

  const notifyUserActivity = useCallback(() => {
    const now = Date.now()
    lastActivityRef.current = now
    if (screensaverPreviewRef.current && now - saverShownAtRef.current < 400) {
      return
    }
    if (screensaverActiveRef.current) setScreensaverActive(false)
    if (screensaverPreviewRef.current) setScreensaverPreview(null)
  }, [])

  const dismissScreensaver = useCallback(() => {
    const now = Date.now()
    if (screensaverPreviewRef.current && now - saverShownAtRef.current < 400) {
      return
    }
    setScreensaverActive(false)
    setScreensaverPreview(null)
    lastActivityRef.current = now
  }, [])

  const previewScreensaver = useCallback((id: ScreensaverId) => {
    if (id === 'none') return
    saverShownAtRef.current = Date.now()
    lastActivityRef.current = Date.now()
    setScreensaverPreview(id)
  }, [])

  useEffect(() => {
    if (!sessionActive) return
    if (settings.screensaver === 'none') return

    lastActivityRef.current = Date.now()

    const tick = window.setInterval(() => {
      if (screensaverPreviewRef.current || screensaverActiveRef.current) return
      const idleMs = Date.now() - lastActivityRef.current
      if (idleMs >= settings.screensaverTimeoutSec * 1000) {
        saverShownAtRef.current = Date.now()
        setScreensaverActive(true)
      }
    }, 1000)

    return () => window.clearInterval(tick)
  }, [sessionActive, settings.screensaver, settings.screensaverTimeoutSec])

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