import { defineApp, lazyApp } from '../types'

const InternetExplorerApp = lazyApp(() => import('./internet-explorer-app').then((m) => m.InternetExplorerApp))

export const internetExplorerApp = defineApp({
  id: 'internet-explorer',
  titleKey: 'app.ie.title',
  desktopLabelKey: 'app.ie.desktop',
  startMenuLabelKey: 'app.ie.title',
  iconSrc: '/icons/ie.png',
  smallIconSrc: '/icons/ie-page.png',
  startMenuIconSrc: '/icons/ie-small.png',
  defaultWidth: 740,
  defaultHeight: 530,
  defaultX: 108,
  defaultY: 30,
  showOnDesktop: true,
  startMenuGroup: 'internet-explorer',
  allowMultiple: true,
  resizable: true,
  minWidth: 520,
  minHeight: 360,
  noBodyPadding: true,
  Window: InternetExplorerApp,
})
