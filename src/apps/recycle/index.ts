import { defineApp } from '../types'
import { RecycleApp } from './recycle-app'

export const recycleApp = defineApp({
  id: 'recycle',
  titleKey: 'app.recycle.title',
  iconSrc: '/icons/recycle-bin.png',
  smallIconSrc: '/icons/recycle-bin-small.png',
  defaultWidth: 380,
  defaultHeight: 280,
  defaultX: 140,
  defaultY: 112,
  showOnDesktop: true,
  resizable: true,
  minWidth: 240,
  minHeight: 180,
  noBodyPadding: true,
  Window: RecycleApp,
})
