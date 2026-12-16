import { defineApp, lazyApp } from '../types'

const PrintersApp = lazyApp(() => import('./printers-app').then((m) => m.PrintersApp))

export const printersApp = defineApp({
  id: 'printers',
  titleKey: 'app.printers.title',
  startMenuLabelKey: 'start.printers',
  iconSrc: '/icons/folder-printers.png',
  smallIconSrc: '/icons/folder-printers-small.png',
  defaultWidth: 420,
  defaultHeight: 290,
  defaultX: 165,
  defaultY: 96,
  resizable: true,
  minWidth: 280,
  minHeight: 200,
  noBodyPadding: true,
  Window: PrintersApp,
})
