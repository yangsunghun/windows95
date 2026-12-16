import { defineApp, lazyApp } from '../types'

const ExplorerApp = lazyApp(() => import('./explorer-app').then((m) => m.ExplorerApp))

export const explorerApp = defineApp({
  id: 'explorer',
  titleKey: 'app.explorer.title',
  startMenuLabelKey: 'app.explorer.short',
  iconSrc: '/icons/explorer.png',
  smallIconSrc: '/icons/explorer-small.png',
  startMenuGroup: 'programs',
  allowMultiple: true,
  resizable: true,
  defaultWidth: 640,
  defaultHeight: 450,
  minWidth: 420,
  minHeight: 280,
  noBodyPadding: true,
  defaultX: 112,
  defaultY: 56,
  Window: ExplorerApp,
})
