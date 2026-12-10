import { defineApp } from '../types'
import { DisplayPropertiesApp } from './display-properties-app'

export const displayPropertiesApp = defineApp({
  id: 'display-properties',
  titleKey: 'app.display.title',
  iconSrc: '/icons/computer-display.png',
  smallIconSrc: '/icons/computer-display.png',
  defaultWidth: 432,
  defaultHeight: 420,
  defaultX: 180,
  defaultY: 64,
  Window: DisplayPropertiesApp,
})