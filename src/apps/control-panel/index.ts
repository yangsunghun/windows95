import { defineApp } from '../types'
import { ControlPanelApp } from './control-panel-app'

export const controlPanelApp = defineApp({
  id: 'control-panel',
  titleKey: 'app.controlPanel.title',
  iconSrc: '/icons/control-panel.png',
  smallIconSrc: '/icons/control-panel-small.png',
  defaultWidth: 440,
  defaultHeight: 320,
  defaultX: 140,
  defaultY: 64,
  startMenuGroup: 'settings',
  resizable: true,
  minWidth: 260,
  minHeight: 200,
  noBodyPadding: true,
  Window: ControlPanelApp,
})
