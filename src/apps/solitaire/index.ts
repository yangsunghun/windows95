import { defineApp } from '../types'
import { SolitaireApp } from './solitaire-app'

export const solitaireApp = defineApp({
  id: 'solitaire',
  titleKey: 'app.solitaire.title',
  startMenuLabelKey: 'app.solitaire.title',
  iconSrc: '/icons/solitaire.png',
  smallIconSrc: '/icons/solitaire-small.png',
  defaultWidth: 624,
  defaultHeight: 492,
  defaultX: 160,
  defaultY: 48,
  startMenuGroup: 'games',
  resizable: true,
  minWidth: 576,
  minHeight: 420,
  noBodyPadding: true,
  Window: SolitaireApp,
})
