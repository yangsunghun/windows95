import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { TranslationKey } from '../i18n/translations'

export function lazyApp<T extends ComponentType<AppWindowProps>>(
  loader: () => Promise<T>,
): LazyExoticComponent<T> {
  return lazy(() => loader().then((Component) => ({ default: Component })))
}

export type StartMenuGroup =
  | 'programs'
  | 'accessories'
  | 'internet-explorer'
  | 'games'
  | 'settings'
  | 'find'

export type InstalledAppInfo = {
  id: string
  titleKey: TranslationKey
  shortLabelKey?: TranslationKey
  iconSrc: string
  smallIconSrc?: string
}

export type AppLaunchParams = {
  fileId?: string
  folderId?: string
  pcCommService?: 'hitel' | 'chollian' | 'nownuri'
}

export type OpenAppFn = (appId: string, params?: AppLaunchParams) => void

export type AppWindowProps = {
  windowId: string
  appId: string
  launchParams?: AppLaunchParams
  close: () => void
  openApp: OpenAppFn
  openFsNode: (nodeId: string) => void
  setTitle: (title: string) => void
  resize: (width: number, height: number) => void
  installedApps: readonly InstalledAppInfo[]
}

export type AppModule<Id extends string = string> = {
  id: Id
  titleKey: TranslationKey
  desktopLabelKey?: TranslationKey
  startMenuLabelKey?: TranslationKey
  iconSrc: string
  smallIconSrc?: string
  startMenuIconSrc?: string
  defaultWidth: number
  defaultHeight: number
  defaultX: number
  defaultY: number
  showOnDesktop?: boolean
  startMenuGroup?: StartMenuGroup
  openOnLoad?: boolean
  shouldOpenOnLoad?: () => boolean
  allowMultiple?: boolean
  resizable?: boolean
  minWidth?: number
  minHeight?: number
  noBodyPadding?: boolean
  hideMinMax?: boolean
  hideTitleIcon?: boolean
  Window: ComponentType<AppWindowProps>
}

export function defineApp<const Id extends string>(module: AppModule<Id>): AppModule<Id> {
  return module
}
