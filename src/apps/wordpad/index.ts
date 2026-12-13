import { defineApp } from '../types'
import { WordpadApp } from './wordpad-app'

export const wordpadApp = defineApp({
  id: 'wordpad',
  titleKey: 'app.wordpad.title',
  startMenuLabelKey: 'app.wordpad.short',
  iconSrc: '/icons/wordpad.png',
  smallIconSrc: '/icons/wordpad-small.png',
  defaultWidth: 560,
  defaultHeight: 400,
  defaultX: 120,
  defaultY: 64,
  startMenuGroup: 'accessories',
  allowMultiple: true,
  resizable: true,
  minWidth: 380,
  minHeight: 280,
  noBodyPadding: true,
  Window: WordpadApp,
})
