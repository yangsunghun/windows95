import { defineApp } from '../types'
import { DateTimeApp } from './date-time-app'

export const dateTimeApp = defineApp({
  id: 'date-time',
  titleKey: 'app.dateTime.title',
  iconSrc: '/icons/date-time.png',
  smallIconSrc: '/icons/date-time-small.png',
  defaultWidth: 420,
  defaultHeight: 368,
  defaultX: 200,
  defaultY: 96,
  hideMinMax: true,
  Window: DateTimeApp,
})
