import { defineApp, lazyApp } from '../types'

const SystemPropertiesApp = lazyApp(() => import('./system-properties-app').then((m) => m.SystemPropertiesApp))

export const systemPropertiesApp = defineApp({
  id: 'system-properties',
  titleKey: 'app.system.title',
  iconSrc: '/icons/system.png',
  smallIconSrc: '/icons/system-small.png',
  defaultWidth: 424,
  defaultHeight: 420,
  defaultX: 250,
  defaultY: 100,
  hideMinMax: true,
  Window: SystemPropertiesApp,
})
