import { useMemo, useState } from 'react'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

type ViewMode = 'large' | 'small' | 'details'

export function RecycleApp({ close, openApp }: AppWindowProps) {
  const { t } = useI18n()
  const [viewMode, setViewMode] = useState<ViewMode>('large')
  const [showStatusBar, setShowStatusBar] = useState(true)

  const menus = useMemo<MenubarMenu[]>(
    () => [
      {
        id: 'file',
        label: t('menu.file'),
        items: [
          { label: t('menu.emptyRecycle'), disabled: true },
          { type: 'divider' },
          { label: t('menu.close'), onSelect: close },
        ],
      },
      {
        id: 'edit',
        label: t('menu.edit'),
        items: [
          { label: t('menu.undo'), shortcut: 'Ctrl+Z', disabled: true },
          { type: 'divider' },
          { label: t('menu.selectAll'), shortcut: 'Ctrl+A', disabled: true },
        ],
      },
      {
        id: 'view',
        label: t('menu.view'),
        items: [
          {
            label: t('menu.statusBar'),
            checked: showStatusBar,
            onSelect: () => setShowStatusBar((s) => !s),
          },
          { type: 'divider' },
          {
            label: t('menu.largeIcons'),
            checked: viewMode === 'large',
            onSelect: () => setViewMode('large'),
          },
          {
            label: t('menu.smallIcons'),
            checked: viewMode === 'small',
            onSelect: () => setViewMode('small'),
          },
          {
            label: t('menu.details'),
            checked: viewMode === 'details',
            onSelect: () => setViewMode('details'),
          },
          { type: 'divider' },
          { label: t('menu.refresh'), shortcut: 'F5' },
        ],
      },
      {
        id: 'help',
        label: t('menu.help'),
        items: [
          { label: t('menu.helpTopics'), onSelect: () => openApp('help') },
          { type: 'divider' },
          { label: t('menu.aboutWindows'), onSelect: () => openApp('welcome') },
        ],
      },
    ],
    [close, openApp, showStatusBar, t, viewMode],
  )

  return (
    <div className="w95-shell-app">
      <Win95Menubar menus={menus} />
      <div className="w95-explorer-view w95-bevel-in" />
      {showStatusBar ? (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">{t('status.objects', { count: 0 })}</div>
          <div className="w95-statusbar__pane w95-tray">{t('status.bytes', { count: 0 })}</div>
        </div>
      ) : null}
    </div>
  )
}
