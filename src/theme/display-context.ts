import { createContext } from 'react'
import type { DisplaySettings, ScreensaverId } from './display-settings'

export type DisplayContextValue = {
  settings: DisplaySettings
  commitSettings: (next: DisplaySettings) => void
  screensaverActive: boolean
  screensaverPreview: ScreensaverId | null
  dismissScreensaver: () => void
  previewScreensaver: (id: ScreensaverId) => void
  notifyUserActivity: () => void
  setSessionActive: (active: boolean) => void
}

export const DisplayContext = createContext<DisplayContextValue | null>(null)