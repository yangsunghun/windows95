import { computerApp } from './computer'
import { controlPanelApp } from './control-panel'
import { helpApp } from './help'
import { notepadApp } from './notepad'
import { recycleApp } from './recycle'
import { regionalSettingsApp } from './regional-settings'
import type { AppModule } from './types'
import { welcomeApp } from './welcome'

export const APP_MODULES = [
  welcomeApp,
  computerApp,
  recycleApp,
  notepadApp,
  helpApp,
  controlPanelApp,
  regionalSettingsApp,
] as const

export type AppId = (typeof APP_MODULES)[number]['id']

export const APPS_BY_ID: Record<AppId, AppModule<AppId>> = Object.fromEntries(
  APP_MODULES.map((mod) => [mod.id, mod]),
) as Record<AppId, AppModule<AppId>>

export const DESKTOP_APPS = APP_MODULES.filter((app) => app.showOnDesktop)
export const START_MENU_APPS = APP_MODULES.filter((app) => app.showInStartMenu)

export function isAppId(value: string): value is AppId {
  return value in APPS_BY_ID
}
