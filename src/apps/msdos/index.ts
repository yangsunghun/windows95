import { defineApp, lazyApp } from '../types'

const MsDosApp = lazyApp(() => import('./msdos-app').then((m) => m.MsDosApp))

export const msdosApp = defineApp({
  id: 'msdos',
  titleKey: 'app.msdos.title',
  startMenuLabelKey: 'app.msdos.title',
  iconSrc: '/icons/msdos.png',
  smallIconSrc: '/icons/msdos.png',
  defaultWidth: 560,
  defaultHeight: 372,
  defaultX: 150,
  defaultY: 78,
  startMenuGroup: 'programs',
  allowMultiple: true,
  resizable: true,
  minWidth: 340,
  minHeight: 220,
  noBodyPadding: true,
  Window: MsDosApp,
})
