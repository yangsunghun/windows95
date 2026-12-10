import { defineApp } from '../types'
import { WelcomeApp } from './welcome-app'
import { readShowWelcomeOnStart } from './welcome-storage'

export const welcomeApp = defineApp({
  id: 'welcome',
  titleKey: 'app.welcome.title',
  iconSrc: '/icons/help.png',
  smallIconSrc: '/icons/help-small.png',
  defaultWidth: 576,
  defaultHeight: 294,
  defaultX: 112,
  defaultY: 110,
  shouldOpenOnLoad: readShowWelcomeOnStart,
  hideMinMax: true,
  hideTitleIcon: true,
  noBodyPadding: true,
  Window: WelcomeApp,
})
