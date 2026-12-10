import type { ComponentType } from 'react'

export type AppWindowProps = {
  windowId: string
  appId: string
  close: () => void
  openApp: (appId: string) => void
  setTitle: (title: string) => void
}

export type AppModule<Id extends string = string> = {
  id: Id
  title: string
  desktopLabel?: string
  startMenuLabel?: string
  iconSrc: string
  smallIconSrc?: string
  defaultWidth: number
  defaultHeight: number
  defaultX: number
  defaultY: number
  showOnDesktop?: boolean
  showInStartMenu?: boolean
  openOnLoad?: boolean
  allowMultiple?: boolean
  noBodyPadding?: boolean
  Window: ComponentType<AppWindowProps>
}

export function defineApp<const Id extends string>(module: AppModule<Id>): AppModule<Id> {
  return module
}
