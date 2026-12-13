import { defineApp } from '../types'
import { TaskbarPropertiesApp } from './taskbar-properties-app'

export const taskbarPropertiesApp = defineApp({
  id: 'taskbar-properties',
  titleKey: 'app.taskbarProperties.title',
  startMenuLabelKey: 'start.taskbar',
  iconSrc: '/icons/taskbar.png',
  smallIconSrc: '/icons/taskbar.png',
  defaultWidth: 386,
  defaultHeight: 400,
  defaultX: 190,
  defaultY: 78,
  resizable: false,
  noBodyPadding: true,
  hideMinMax: true,
  Window: TaskbarPropertiesApp,
})
