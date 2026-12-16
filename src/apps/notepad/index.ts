import { defineApp, lazyApp } from '../types'

const NotepadApp = lazyApp(() => import('./notepad-app').then((m) => m.NotepadApp))

export const notepadApp = defineApp({
  id: 'notepad',
  titleKey: 'app.notepad.title',
  desktopLabelKey: 'app.notepad.short',
  startMenuLabelKey: 'app.notepad.short',
  iconSrc: '/icons/notepad.png',
  smallIconSrc: '/icons/notepad-small.png',
  defaultWidth: 440,
  defaultHeight: 300,
  defaultX: 160,
  defaultY: 72,
  showOnDesktop: true,
  startMenuGroup: 'accessories',
  allowMultiple: true,
  resizable: true,
  minWidth: 240,
  minHeight: 160,
  noBodyPadding: true,
  Window: NotepadApp,
})
