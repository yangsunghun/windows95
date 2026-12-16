import { defineApp, lazyApp } from '../types'

const PaintApp = lazyApp(() => import('./paint-app').then((m) => m.PaintApp))

export const paintApp = defineApp({
  id: 'paint',
  titleKey: 'app.paint.title',
  startMenuLabelKey: 'app.paint.short',
  iconSrc: '/icons/paint.png',
  smallIconSrc: '/icons/paint-small.png',
  defaultWidth: 590,
  defaultHeight: 430,
  defaultX: 180,
  defaultY: 42,
  startMenuGroup: 'accessories',
  resizable: true,
  minWidth: 380,
  minHeight: 300,
  noBodyPadding: true,
  Window: PaintApp,
})
