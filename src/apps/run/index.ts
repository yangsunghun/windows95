import { defineApp, lazyApp } from '../types'

const RunApp = lazyApp(() => import('./run-app').then((m) => m.RunApp))

export const runApp = defineApp({
  id: 'run',
  titleKey: 'app.run.title',
  iconSrc: '/icons/run.png',
  smallIconSrc: '/icons/run-small.png',
  defaultWidth: 360,
  defaultHeight: 192,
  defaultX: 24,
  defaultY: 240,
  Window: RunApp,
})
