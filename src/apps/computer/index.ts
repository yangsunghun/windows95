import { defineApp, lazyApp } from '../types'

const ComputerApp = lazyApp(() => import('./computer-app').then((m) => m.ComputerApp))

export const computerApp = defineApp({
  id: 'computer',
  titleKey: 'app.computer.title',
  iconSrc: '/icons/computer.png',
  smallIconSrc: '/icons/computer-small.png',
  defaultWidth: 560,
  defaultHeight: 380,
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
