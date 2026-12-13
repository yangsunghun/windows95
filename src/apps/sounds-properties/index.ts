import { defineApp } from '../types'
import { SoundsPropertiesApp } from './sounds-properties-app'

export const soundsPropertiesApp = defineApp({
  id: 'sounds-properties',
  titleKey: 'app.sounds.title',
  iconSrc: '/icons/computer-sounds.png',
  smallIconSrc: '/icons/computer-sounds-small.png',
  defaultWidth: 416,
  defaultHeight: 432,
  defaultX: 230,
  defaultY: 94,
  hideMinMax: true,
  Window: SoundsPropertiesApp,
})
