import { useMemo, useState, type CSSProperties } from 'react'
import { Win95IconLabel } from '../../components/win95-icon-label'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

type ViewMode = 'large' | 'small' | 'details'

type ControlPanelItem = {
  id: string
  labelKey: TranslationKey
  descKey: TranslationKey
  iconSrc: string
  targetAppId?: string
}

const ITEMS: ControlPanelItem[] = [
  {
    id: 'date-time',
    labelKey: 'cp.dateTime',
    descKey: 'cp.dateTimeDesc',
    iconSrc: '/icons/date-time.png',
    targetAppId: 'date-time',
  },
  {
    id: 'display',
    labelKey: 'cp.display',
    descKey: 'cp.displayDesc',
    iconSrc: '/icons/computer-display.png',
    targetAppId: 'display-properties',
  },
  {
    id: 'keyboard',
    labelKey: 'cp.keyboard',
    descKey: 'cp.keyboardDesc',
    iconSrc: '/icons/keyboard.png',
    targetAppId: 'keyboard-properties',
  },
  {
    id: 'mouse',
    labelKey: 'cp.mouse',
    descKey: 'cp.mouseDesc',
    iconSrc: '/icons/mouse.png',
    targetAppId: 'mouse-properties',
  },
  {
    id: 'network',
    labelKey: 'cp.network',
    descKey: 'cp.networkDesc',
    iconSrc: '/icons/network.png',
    targetAppId: 'network-properties',
  },
  {
    id: 'regional-settings',
    labelKey: 'cp.regional',
    descKey: 'cp.regionalDesc',
    iconSrc: '/icons/regional.png',
    targetAppId: 'regional-settings',
  },
  {
    id: 'sounds',
    labelKey: 'cp.sounds',
    descKey: 'cp.soundsDesc',
    iconSrc: '/icons/computer-sounds.png',
    targetAppId: 'sounds-properties',
  },
  {
    id: 'system',
    labelKey: 'cp.system',
    descKey: 'cp.systemDesc',
    iconSrc: '/icons/system.png',
    targetAppId: 'system-properties',
  },
]

export function ControlPanelApp({ close, openApp }: AppWindowProps) {
  const { t } = useI18n()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('large')
  const [showStatusBar, setShowStatusBar] = useState(true)

  const selectedItem = ITEMS.find((item) => item.id === selectedId) ?? null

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
            onSelect: () => setSelectedId(ITEMS[0].id),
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
            onSelect: () => setSelectedId(null),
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
                onDoubleClick={() => {
                  if (item.targetAppId) openApp(item.targetAppId)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && item.targetAppId) {
                    openApp(item.targetAppId)
                  }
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
                  key={item.id}
                  type="button"
                  className={`w95-details-row${selectedId === item.id ? ' w95-details-row--selected' : ''}`}
                  onMouseDown={(e) => {
                    e.stopPropagation()
                    setSelectedId(item.id)
                  }}
                  onDoubleClick={() => {
                    if (item.targetAppId) openApp(item.targetAppId)
                  }}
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
        </div>
      ) : null}
    </div>
  )
}
