import { defineApp } from '../types'
import { KeyboardPropertiesApp } from './keyboard-properties-app'

export const keyboardPropertiesApp = defineApp({
  id: 'keyboard-properties',
  titleKey: 'app.keyboardProperties.title',
  iconSrc: '/icons/keyboard.png',
  defaultWidth: 386,
  defaultHeight: 416,
  defaultX: 200,
  defaultY: 68,
  resizable: false,
  noBodyPadding: true,
  hideMinMax: true,
  Window: KeyboardPropertiesApp,
})
