import { defineApp } from '../types'
import { ComputerApp } from './computer-app'

export const computerApp = defineApp({
  id: 'computer',
  titleKey: 'app.computer.title',
  iconSrc: '/icons/computer.png',
  smallIconSrc: '/icons/computer-small.png',
  defaultWidth: 420,
  defaultHeight: 300,
  defaultX: 120,
  defaultY: 88,
  showOnDesktop: true,
  startMenuGroup: 'programs',
  resizable: true,
  minWidth: 240,
  minHeight: 180,
  noBodyPadding: true,
  Window: ComputerApp,
})
