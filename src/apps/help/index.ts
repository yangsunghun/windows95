import { defineApp, lazyApp } from '../types'

const HelpApp = lazyApp(() => import('./help-app').then((m) => m.HelpApp))

export const helpApp = defineApp({
  id: 'help',
  titleKey: 'app.help.title',
  startMenuLabelKey: 'app.help.short',
  iconSrc: '/icons/help.png',
  smallIconSrc: '/icons/help-small.png',
  defaultWidth: 500,
  defaultHeight: 430,
  defaultX: 160,
  defaultY: 64,
  resizable: true,
  minWidth: 380,
  minHeight: 320,
  noBodyPadding: true,
  Window: HelpApp,
})
