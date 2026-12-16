import { useState, type CSSProperties } from 'react'
import { Win95IconLabel } from '../../components/win95-icon-label'
import type { MenubarMenu } from '../../components/win95-menubar'
import {
  Win95ExplorerToolSprite,
  Win95Rebar,
  Win95RebarAddressBand,
  Win95RebarMenubarRow,
  Win95RebarSeparator,
  Win95RebarSplitButton,
  Win95RebarToolbarRow,
  Win95RebarToolButton,
  Win95ShellStatusZone,
  type RebarAddressLocation,
  type RebarMenuItem,
} from '../../components/win95-rebar'
import { FS_FOLDER_ID } from '../../fs'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'
import { CONTROL_PANEL_APPLETS } from './applets'

type ViewMode = 'large' | 'small' | 'details'

const ITEMS = CONTROL_PANEL_APPLETS

export function ControlPanelApp({ close, openApp }: AppWindowProps) {
  const { t } = useI18n()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('large')
  const [showToolbar, setShowToolbar] = useState(true)
  const [showAddressBar, setShowAddressBar] = useState(true)
  const [showStatusBar, setShowStatusBar] = useState(true)

  const selectedItem = ITEMS.find((item) => item.id === selectedId) ?? null

  const cycleViewMode = () => {
    setViewMode((prev) => (prev === 'large' ? 'small' : prev === 'small' ? 'details' : 'large'))
  }

  const viewsMenuItems: RebarMenuItem[] = [
    {
      key: 'large',
      label: t('menu.largeIcons'),
      radio: viewMode === 'large',
      onSelect: () => setViewMode('large'),
    },
    {
      key: 'small',
      label: t('menu.smallIcons'),
      radio: viewMode === 'small',
      onSelect: () => setViewMode('small'),
    },
    {
      key: 'details',
      label: t('menu.details'),
      radio: viewMode === 'details',
      onSelect: () => setViewMode('details'),
    },
  ]

  const addressLocations: RebarAddressLocation[] = [
    {
      key: 'control-panel',
      label: t('computer.controlPanel'),
      iconSrc: '/icons/control-panel.png',
      active: true,
      onSelect: () => {},
    },
    {
      key: 'computer',
      label: t('app.computer.title'),
      iconSrc: '/icons/computer-small.png',
      onSelect: () => openApp('computer'),
    },
    {
      key: 'drive-c',
      label: 'C:\\',
      iconSrc: '/icons/disk.png',
      onSelect: () => openApp('computer', { folderId: FS_FOLDER_ID.C_DRIVE }),
    },
    {
      key: 'printers',
      label: t('computer.printers'),
      iconSrc: '/icons/folder-printers-small.png',
      onSelect: () => openApp('printers'),
    },
    {
      key: 'recycle',
      label: t('app.recycle.title'),
      iconSrc: '/icons/recycle-bin-small.png',
      onSelect: () => openApp('recycle'),
    },
  ]

  const menus: MenubarMenu[] = [
    {
      id: 'file',
      label: t('menu.file'),
      items: [
        {
          label: t('menu.open'),
          disabled: !selectedItem,
          onSelect: () => {
            if (selectedItem) openApp(selectedItem.targetAppId)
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
          onSelect: () => setSelectedId(ITEMS[0]?.id ?? null),
        },
      ],
    },
    {
      id: 'view',
      label: t('menu.view'),
      items: [
        {
          label: t('explorer.toolbar'),
          checked: showToolbar,
          onSelect: () => setShowToolbar((v) => !v),
        },
        {
          label: t('explorer.addressBar'),
          checked: showAddressBar,
          onSelect: () => setShowAddressBar((v) => !v),
        },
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
          onSelect: () => setSelectedId(null),
        },
      ],
    },
    {
      id: 'go',
      label: t('explorer.menuGo'),
      items: [
        { label: t('menu.upOneLevel'), onSelect: () => openApp('computer') },
        { type: 'divider' },
        { label: t('app.computer.title'), onSelect: () => openApp('computer') },
        { label: t('app.explorer.short'), onSelect: () => openApp('explorer') },
      ],
    },
    {
      id: 'favorites',
      label: t('explorer.menuFavorites'),
      items: [{ label: t('app.ie.title'), onSelect: () => openApp('internet-explorer') }],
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
  ]

  return (
    <div className="w95-shell-app">
      <Win95Rebar>
        <Win95RebarMenubarRow menus={menus} />

      {showToolbar ? (
        <Win95RebarToolbarRow>
          <Win95RebarSplitButton
            icon={<Win95ExplorerToolSprite name="back" />}
            label={t('explorer.tbBack')}
            disabled
            menuItems={[]}
            onClick={() => {}}
          />
          <Win95RebarSplitButton
            icon={<Win95ExplorerToolSprite name="forward" />}
            label={t('explorer.tbForward')}
            disabled
            menuItems={[]}
            onClick={() => {}}
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="up" />}
            label={t('explorer.tbUp')}
            title={t('menu.upOneLevel')}
            onClick={() => openApp('computer')}
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="cut" />}
            label={t('explorer.tbCut')}
            title={t('menu.cut')}
            disabled
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="copy" />}
            label={t('explorer.tbCopy')}
            title={t('menu.copy')}
            disabled
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="paste" />}
            label={t('explorer.tbPaste')}
            title={t('menu.paste')}
            disabled
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="undo" />}
            label={t('explorer.tbUndo')}
            disabled
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="delete" />}
            label={t('explorer.tbDelete')}
            title={t('ctx.delete')}
            disabled
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="properties" />}
            label={t('explorer.tbProperties')}
            onClick={() => openApp(selectedItem ? selectedItem.targetAppId : 'system-properties')}
          />

          <Win95RebarSeparator />

          <Win95RebarSplitButton
            icon={<Win95ExplorerToolSprite name="views" />}
            label={t('explorer.tbViews')}
            menuItems={viewsMenuItems}
            showCheckColumn
            menuMinWidth={118}
            align="right"
            onClick={cycleViewMode}
          />
        </Win95RebarToolbarRow>
      ) : null}

      {showAddressBar ? (
        <Win95RebarAddressBand
          label={t('explorer.address')}
          iconSrc="/icons/control-panel.png"
          text={t('computer.controlPanel')}
          locations={addressLocations}
        />
      ) : null}
      </Win95Rebar>

      <div
        className={`w95-explorer-view w95-bevel-in${viewMode === 'details' ? ' w95-explorer-view--details' : ''}`}
        onMouseDown={(e) => {
          if (!e.currentTarget.closest('.w95-window--inactive')) setSelectedId(null)
        }}
        role="presentation"
      >
        {viewMode === 'large' ? (
          <div className="w95-icon-grid">
            {ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`w95-grid-icon${selectedId === item.id ? ' w95-grid-icon--selected' : ''}${focusedId === item.id ? ' w95-grid-icon--focused' : ''}`}
                onMouseDown={(e) => {
                  e.stopPropagation()
                  setSelectedId(item.id)
                  setFocusedId(item.id)
                }}
                onDoubleClick={() => openApp(item.targetAppId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') openApp(item.targetAppId)
                }}
              >
                <span
                  className="w95-icon-glyph"
                  style={{ '--w95-icon-mask': `url("${item.iconSrc}")` } as CSSProperties}
                >
                  <img src={item.iconSrc} alt="" width={32} height={32} draggable={false} />
                </span>
                <Win95IconLabel text={t(item.labelKey)} className="w95-grid-icon__label" />
              </button>
            ))}
          </div>
        ) : viewMode === 'small' ? (
          <div className="w95-icon-list-small">
            {ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`w95-small-icon${selectedId === item.id ? ' w95-small-icon--selected' : ''}`}
                onMouseDown={(e) => {
                  e.stopPropagation()
                  setSelectedId(item.id)
                }}
                onDoubleClick={() => openApp(item.targetAppId)}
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
                  key={item.id}
                  type="button"
                  className={`w95-details-row${selectedId === item.id ? ' w95-details-row--selected' : ''}`}
                  onMouseDown={(e) => {
                    e.stopPropagation()
                    setSelectedId(item.id)
                  }}
                  onDoubleClick={() => openApp(item.targetAppId)}
                >
                  <span className="w95-details-row__name">
                    <img src={item.iconSrc} alt="" width={16} height={16} draggable={false} />
                    <span>{t(item.labelKey)}</span>
                  </span>
                  <span className="w95-details-row__desc">{t(item.descKey)}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {showStatusBar ? (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">
            {selectedItem
              ? t(selectedItem.descKey)
              : t('status.objects', { count: ITEMS.length })}
          </div>
          <Win95ShellStatusZone label={t('app.computer.title')} />
        </div>
      ) : null}
    </div>
  )
}
