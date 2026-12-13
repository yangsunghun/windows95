import { defineApp } from '../types'
import { InternetExplorerApp } from './internet-explorer-app'

export const internetExplorerApp = defineApp({
  id: 'internet-explorer',
  titleKey: 'app.ie.title',
  desktopLabelKey: 'app.ie.desktop',
  startMenuLabelKey: 'app.ie.title',
  iconSrc: '/icons/ie.png',
  smallIconSrc: '/icons/ie-page.png',
  defaultWidth: 740,
  defaultHeight: 530,
  defaultX: 108,
  defaultY: 30,
  showOnDesktop: true,
  startMenuGroup: 'programs',
  allowMultiple: true,
  resizable: true,
  minWidth: 520,
  minHeight: 360,
  noBodyPadding: true,
  Window: InternetExplorerApp,
})
