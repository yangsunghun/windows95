import { defineApp, lazyApp } from '../types'

const NetworkPropertiesApp = lazyApp(() => import('./network-properties-app').then((m) => m.NetworkPropertiesApp))

export const networkPropertiesApp = defineApp({
  id: 'network-properties',
  titleKey: 'app.networkProperties.title',
  iconSrc: '/icons/network.png',
  defaultWidth: 400,
  defaultHeight: 420,
  defaultX: 214,
  defaultY: 74,
  resizable: false,
  noBodyPadding: true,
  hideMinMax: true,
  Window: NetworkPropertiesApp,
})
