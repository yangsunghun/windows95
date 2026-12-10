import { defineApp } from '../types'
import { RegionalSettingsApp } from './regional-settings-app'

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
