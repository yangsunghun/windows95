import { defineApp } from '../types'
import { WelcomeApp } from './welcome-app'

export const welcomeApp = defineApp({
  id: 'welcome',
  titleKey: 'app.welcome.title',
  iconSrc: '/icons/help.png',
  smallIconSrc: '/icons/help-small.png',
  defaultWidth: 440,
  defaultHeight: 270,
  defaultX: 112,
  defaultY: 48,
  openOnLoad: true,
  Window: WelcomeApp,
})
