import { defineApp, lazyApp } from '../types'

const DisplayPropertiesApp = lazyApp(() => import('./display-properties-app').then((m) => m.DisplayPropertiesApp))

export const displayPropertiesApp = defineApp({
  id: 'display-properties',
  titleKey: 'app.display.title',
  iconSrc: '/icons/computer-display.png',
  smallIconSrc: '/icons/computer-display-small.png',
  defaultWidth: 468,
  /** Win95 DISP.CPL–style height (client fits monitor + lists + OK row). */
  defaultHeight: 488,
  minWidth: 420,
  minHeight: 468,
  noBodyPadding: true,
  defaultX: 180,
  defaultY: 64,
  Window: DisplayPropertiesApp,
})