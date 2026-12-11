import { defineApp } from '../types'
import { SystemPropertiesApp } from './system-properties-app'

export const systemPropertiesApp = defineApp({
  id: 'system-properties',
  titleKey: 'app.system.title',
  iconSrc: '/icons/computer.png',
  smallIconSrc: '/icons/computer-small.png',
  defaultWidth: 424,
  defaultHeight: 420,
  defaultX: 250,
  defaultY: 100,
  hideMinMax: true,
  Window: SystemPropertiesApp,
})
