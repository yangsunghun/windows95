import { defineApp } from '../types'
import { MousePropertiesApp } from './mouse-properties-app'

export const mousePropertiesApp = defineApp({
  id: 'mouse-properties',
  titleKey: 'app.mouse.title',
  iconSrc: '/icons/mouse.png',
  smallIconSrc: '/icons/mouse.png',
  defaultWidth: 416,
  defaultHeight: 432,
  defaultX: 210,
  defaultY: 82,
  hideMinMax: true,
  Window: MousePropertiesApp,
})
