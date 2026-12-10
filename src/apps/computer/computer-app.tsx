import { useMemo, useState } from 'react'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

type ViewMode = 'large' | 'small' | 'details'

const ITEMS: { labelKey: TranslationKey; iconSrc: string; targetAppId?: string }[] = [
  { labelKey: 'computer.floppy', iconSrc: '/icons/diskette.png' },
  { labelKey: 'computer.driveC', iconSrc: '/icons/disk.png' },
  {
    labelKey: 'computer.controlPanel',
    iconSrc: '/icons/control-panel.png',
    targetAppId: 'control-panel',
  },
  { labelKey: 'computer.printers', iconSrc: '/icons/folder-printers.png' },
]

export function ComputerApp({ close, openApp }: AppWindowProps) {
  const { t } = useI18n()
  const [selected, setSelected] = useState<TranslationKey | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('large')
  const [showStatusBar, setShowStatusBar] = useState(true)

  const selectedItem = ITEMS.find((item) => item.labelKey === selected) ?? null

  const menus = useMemo<MenubarMenu[]>(
    () => [
      {
        id: 'file',
        label: t('menu.file'),
        items: [
          {
            label: t('menu.open'),
            disabled: !selectedItem?.targetAppId,
            onSelect: () => {
              if (selectedItem?.targetAppId) openApp(selectedItem.targetAppId)
            },
          },
          { type: 'divider' },
          { label: t('menu.close'), onSelect: close },
        ],
      },
      {
        id: 'edit',
        label: t('menu.edit'),
        items: [
          { label: t('menu.cut'), shortcut: 'Ctrl+X', disabled: true },
          { label: t('menu.copy'), shortcut: 'Ctrl+C', disabled: true },
          { label: t('menu.paste'), shortcut: 'Ctrl+V', disabled: true },
          { type: 'divider' },
          {
            label: t('menu.selectAll'),
            shortcut: 'Ctrl+A',
            onSelect: () => setSelected(ITEMS[0].labelKey),
          },
          {
            label: t('menu.invertSelection'),
            onSelect: () =>
              setSelected((prev) =>
                prev === null ? ITEMS[0].labelKey : null,
              ),
          },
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
          {
            label: t('menu.refresh'),
            shortcut: 'F5',
            onSelect: () => setSelected(null),
          },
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
    [close, openApp, selectedItem, showStatusBar, t, viewMode],
  )

  return (
    <div className="w95-shell-app">
      <Win95Menubar menus={menus} />

      <div
        className={`w95-explorer-view w95-bevel-in${viewMode === 'details' ? ' w95-explorer-view--details' : ''}`}
        onMouseDown={() => setSelected(null)}
        role="presentation"
      >
        {viewMode === 'large' ? (
          <div className="w95-icon-grid">
            {ITEMS.map((item) => (
              <button
                key={item.labelKey}
                type="button"
                className={`w95-grid-icon${selected === item.labelKey ? ' w95-grid-icon--selected' : ''}`}
                onMouseDown={(e) => {
                  e.stopPropagation()
                  setSelected(item.labelKey)
                }}
                onDoubleClick={() => {
                  if (item.targetAppId) openApp(item.targetAppId)
                }}
              >
                <img src={item.iconSrc} alt="" width={32} height={32} draggable={false} />
                <span>{t(item.labelKey)}</span>
              </button>
            ))}
          </div>
        ) : viewMode === 'small' ? (
          <div className="w95-icon-list-small">
            {ITEMS.map((item) => (
              <button
                key={item.labelKey}
                type="button"
                className={`w95-small-icon${selected === item.labelKey ? ' w95-small-icon--selected' : ''}`}
                onMouseDown={(e) => {
                  e.stopPropagation()
                  setSelected(item.labelKey)
                }}
                onDoubleClick={() => {
                  if (item.targetAppId) openApp(item.targetAppId)
                }}
              >
                <img src={item.iconSrc} alt="" width={16} height={16} draggable={false} />
                <span>{t(item.labelKey)}</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="w95-details-header">
              <span className="w95-bevel-out">{t('menu.colName')}</span>
              <span className="w95-bevel-out">{t('menu.colDesc')}</span>
            </div>
            <div className="w95-details-body">
              {ITEMS.map((item) => (
                <button
                  key={item.labelKey}
                  type="button"
                  className={`w95-details-row${selected === item.labelKey ? ' w95-details-row--selected' : ''}`}
                  onMouseDown={(e) => {
                    e.stopPropagation()
                    setSelected(item.labelKey)
                  }}
                  onDoubleClick={() => {
                    if (item.targetAppId) openApp(item.targetAppId)
                  }}
                >
                  <span className="w95-details-row__name">
                    <img src={item.iconSrc} alt="" width={16} height={16} draggable={false} />
                    <span>{t(item.labelKey)}</span>
                  </span>
                  <span className="w95-details-row__desc">
                    {item.targetAppId ? t('app.controlPanel.title') : 'Windows 95'}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {showStatusBar ? (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">
            {t('status.objects', { count: ITEMS.length })}
          </div>
        </div>
      ) : null}
    </div>
  )
}
