import { defineApp } from '../types'
import { ExplorerApp } from './explorer-app'

export const explorerApp = defineApp({
  id: 'explorer',
  titleKey: 'app.explorer.title',
  startMenuLabelKey: 'app.explorer.short',
  iconSrc: '/icons/folder-documents.png',
  smallIconSrc: '/icons/folder-documents.png',
  startMenuGroup: 'programs',
  allowMultiple: true,
  resizable: true,
  defaultWidth: 590,
  defaultHeight: 410,
  minWidth: 380,
  minHeight: 260,
  noBodyPadding: true,
  defaultX: 112,
  defaultY: 56,
  Window: ExplorerApp,
})
