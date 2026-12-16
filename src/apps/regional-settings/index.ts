import { defineApp, lazyApp } from '../types'

const RegionalSettingsApp = lazyApp(() => import('./regional-settings-app').then((m) => m.RegionalSettingsApp))

export const regionalSettingsApp = defineApp({
  id: 'regional-settings',
  titleKey: 'app.regional.title',
  iconSrc: '/icons/regional.png',
  smallIconSrc: '/icons/regional-small.png',
  defaultWidth: 400,
  defaultHeight: 380,
  defaultX: 200,
  defaultY: 76,
  Window: RegionalSettingsApp,
})
