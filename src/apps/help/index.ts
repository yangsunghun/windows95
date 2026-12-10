import { defineApp } from '../types'
import { HelpApp } from './help-app'

export const helpApp = defineApp({
  id: 'help',
  titleKey: 'app.help.title',
  startMenuLabelKey: 'app.help.short',
  iconSrc: '/icons/help.png',
  smallIconSrc: '/icons/help-small.png',
  defaultWidth: 400,
  defaultHeight: 300,
  defaultX: 180,
  defaultY: 96,
  resizable: true,
  minWidth: 260,
  minHeight: 180,
  Window: HelpApp,
})
