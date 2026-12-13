import { useEffect, useState } from 'react'

export type TaskbarSettings = {
  alwaysOnTop: boolean
  autoHide: boolean
  smallStartIcons: boolean
  showClock: boolean
}

const STORAGE_KEY = 'w95.taskbar.v1'

export const DEFAULT_TASKBAR_SETTINGS: TaskbarSettings = {
  alwaysOnTop: true,
  autoHide: false,
  smallStartIcons: false,
  showClock: true,
}

function loadSettings(): TaskbarSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_TASKBAR_SETTINGS
    const p = JSON.parse(raw) as Partial<TaskbarSettings>
    return {
      alwaysOnTop: typeof p.alwaysOnTop === 'boolean' ? p.alwaysOnTop : true,
      autoHide: typeof p.autoHide === 'boolean' ? p.autoHide : false,
      smallStartIcons: typeof p.smallStartIcons === 'boolean' ? p.smallStartIcons : false,
      showClock: typeof p.showClock === 'boolean' ? p.showClock : true,
    }
  } catch {
    return DEFAULT_TASKBAR_SETTINGS
  }
}

let currentSettings: TaskbarSettings = loadSettings()
const listeners = new Set<() => void>()

export function getTaskbarSettings(): TaskbarSettings {
  return currentSettings
}

export function setTaskbarSettings(next: TaskbarSettings): void {
  currentSettings = { ...next }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentSettings))
  } catch {
    // ignore
  }
  listeners.forEach((fn) => fn())
}

export function useTaskbarSettings(): TaskbarSettings {
  const [settings, setSettings] = useState<TaskbarSettings>(currentSettings)

  useEffect(() => {
    const sync = () => setSettings(currentSettings)
    listeners.add(sync)
    return () => {
      listeners.delete(sync)
    }
  }, [])

  return settings
}
