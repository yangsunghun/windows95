import { defineApp } from '../types'
import { HelpApp } from './help-app'

export const helpApp = defineApp({
  id: 'help',
  title: 'Windows Help',
  startMenuLabel: 'Help',
  iconSrc: '/icons/help.png',
  smallIconSrc: '/icons/help-small.png',
  defaultWidth: 400,
  defaultHeight: 300,
  defaultX: 180,
  defaultY: 96,
  showInStartMenu: true,
  Window: HelpApp,
})
