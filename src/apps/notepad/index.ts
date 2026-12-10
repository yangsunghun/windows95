import { defineApp } from '../types'
import { NotepadApp } from './notepad-app'

export const notepadApp = defineApp({
  id: 'notepad',
  title: 'Untitled - Notepad',
  desktopLabel: 'Notepad',
  startMenuLabel: 'Notepad',
  iconSrc: '/icons/notepad.png',
  smallIconSrc: '/icons/notepad-small.png',
  defaultWidth: 440,
  defaultHeight: 300,
  defaultX: 160,
  defaultY: 72,
  showOnDesktop: true,
  showInStartMenu: true,
  allowMultiple: true,
  noBodyPadding: true,
  Window: NotepadApp,
})
