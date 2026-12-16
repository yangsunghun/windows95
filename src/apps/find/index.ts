import { defineApp, lazyApp } from '../types'

const FindApp = lazyApp(() => import('./find-app').then((m) => m.FindApp))

export const findApp = defineApp({
  id: 'find',
  titleKey: 'app.find.title',
  startMenuLabelKey: 'start.findFiles',
  iconSrc: '/icons/find.png',
  smallIconSrc: '/icons/find-small.png',
  defaultWidth: 460,
  defaultHeight: 340,
  defaultX: 160,
  defaultY: 80,
  startMenuGroup: 'find',
  resizable: true,
  minWidth: 360,
  minHeight: 260,
  noBodyPadding: true,
  Window: FindApp,
})
