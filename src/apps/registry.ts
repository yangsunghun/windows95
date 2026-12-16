import { calculatorApp } from './calculator'
import { computerApp } from './computer'
import { controlPanelApp } from './control-panel'
import { dateTimeApp } from './date-time'
import { displayPropertiesApp } from './display-properties'
import { explorerApp } from './explorer'
import { findApp } from './find'
import { helpApp } from './help'
import { internetExplorerApp } from './internet-explorer'
import { keyboardPropertiesApp } from './keyboard-properties'
import { minesweeperApp } from './minesweeper'
import { mousePropertiesApp } from './mouse-properties'
import { msdosApp } from './msdos'
import { networkPropertiesApp } from './network-properties'
import { notepadApp } from './notepad'
import { paintApp } from './paint'
import { printersApp } from './printers'
import { recycleApp } from './recycle'
import { regionalSettingsApp } from './regional-settings'
import { runApp } from './run'
import { solitaireApp } from './solitaire'
import { soundsPropertiesApp } from './sounds-properties'
import { systemPropertiesApp } from './system-properties'
import { taskbarPropertiesApp } from './taskbar-properties'
import type { AppModule, InstalledAppInfo } from './types'
import { welcomeApp } from './welcome'
import { wordpadApp } from './wordpad'

export const APP_MODULES = [
  welcomeApp,
  computerApp,
  recycleApp,
  notepadApp,
  helpApp,
  controlPanelApp,
  regionalSettingsApp,
  findApp,
  runApp,
  minesweeperApp,
  solitaireApp,
  calculatorApp,
  paintApp,
  wordpadApp,
  dateTimeApp,
  displayPropertiesApp,
  keyboardPropertiesApp,
  mousePropertiesApp,
  networkPropertiesApp,
  soundsPropertiesApp,
  systemPropertiesApp,
  printersApp,
  taskbarPropertiesApp,
  msdosApp,
  explorerApp,
  internetExplorerApp,
] as const

export type AppId = (typeof APP_MODULES)[number]['id']

export const APPS_BY_ID: Record<AppId, AppModule<AppId>> = Object.fromEntries(
  APP_MODULES.map((mod) => [mod.id, mod]),
) as Record<AppId, AppModule<AppId>>

export const DESKTOP_APPS = APP_MODULES.filter((app) => app.showOnDesktop)

export const INSTALLED_APPS: readonly InstalledAppInfo[] = APP_MODULES.map((app) => ({
  id: app.id,
  titleKey: app.titleKey,
  shortLabelKey: app.startMenuLabelKey ?? app.desktopLabelKey,
  iconSrc: app.iconSrc,
  smallIconSrc: app.startMenuIconSrc ?? app.smallIconSrc,
}))

export function getAppsByStartGroup(group: NonNullable<AppModule['startMenuGroup']>) {
  return APP_MODULES.filter((app) => app.startMenuGroup === group)
}

export function isAppId(value: string): value is AppId {
  return value in APPS_BY_ID
}
