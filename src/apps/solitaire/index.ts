import { defineApp } from '../types'
import { SolitaireApp } from './solitaire-app'

export const solitaireApp = defineApp({
  id: 'solitaire',
  titleKey: 'app.solitaire.title',
  startMenuLabelKey: 'app.solitaire.title',
  iconSrc: '/icons/solitaire.svg',
  smallIconSrc: '/icons/solitaire.svg',
  defaultWidth: 620,
  defaultHeight: 468,
  defaultX: 160,
  defaultY: 54,
  startMenuGroup: 'games',
  resizable: true,
  minWidth: 586,
  minHeight: 420,
  noBodyPadding: true,
  Window: SolitaireApp,
})
