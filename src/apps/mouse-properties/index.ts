import { defineApp, lazyApp } from '../types'

const MousePropertiesApp = lazyApp(() => import('./mouse-properties-app').then((m) => m.MousePropertiesApp))

export const mousePropertiesApp = defineApp({
  id: 'mouse-properties',
  titleKey: 'app.mouse.title',
  iconSrc: '/icons/mouse.png',
  smallIconSrc: '/icons/mouse.png',
  defaultWidth: 416,
  defaultHeight: 444,
  defaultX: 210,
  defaultY: 82,
  hideMinMax: true,
  Window: MousePropertiesApp,
})
