import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Win95Alert } from '../../components/win95-alert'
import { Win95Button } from '../../components/win95-button'
import { Win95Dialog } from '../../components/win95-dialog'
import { Win95IconLabel } from '../../components/win95-icon-label'
import type { MenubarMenu } from '../../components/win95-menubar'
import {
  Win95CheckGlyph,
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
import { Win95Select, type Win95SelectOption } from '../../components/win95-select'
import { FS_FOLDER_ID } from '../../fs'
import { useI18n } from '../../i18n/use-i18n'
import { playSound } from '../../lib/sound-engine'
import type { AppWindowProps } from '../types'

type ViewMode = 'large' | 'small' | 'details'

type PrinterEntry = {
  id: string
  name: string
  port: string
  isDefault: boolean
}

const STORAGE_KEY = 'w95.printers.v1'

const DEFAULT_PRINTERS: PrinterEntry[] = [
  { id: 'hp-4l', name: 'HP LaserJet 4L', port: 'LPT1:', isDefault: true },
]

const PRINTER_MODELS: readonly string[] = [
  'HP LaserJet 4L',
  'HP DeskJet 660C',
  'Samsung MyLaser ML-60H',
  'Epson Stylus Color II',
  'Canon BJC-4000',
  'Generic / Text Only',
]

const PRINTER_PORTS: readonly string[] = ['LPT1:', 'LPT2:', 'COM1:', 'FILE:']

function loadPrinters(): PrinterEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PRINTERS
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_PRINTERS
    return parsed.filter(
      (p): p is PrinterEntry =>
        p &&
        typeof p.id === 'string' &&
        typeof p.name === 'string' &&
        typeof p.port === 'string' &&
        typeof p.isDefault === 'boolean',
    )
  } catch {
    return DEFAULT_PRINTERS
  }
}

function savePrinters(list: PrinterEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    // ignore storage quota errors
  }
}

export function PrintersApp({ close, openApp }: AppWindowProps) {
  const { t } = useI18n()
  const [printers, setPrinters] = useState<PrinterEntry[]>(loadPrinters)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('large')
  const [showToolbar, setShowToolbar] = useState(true)
  const [showAddressBar, setShowAddressBar] = useState(true)
  const [showStatusBar, setShowStatusBar] = useState(true)

  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardModel, setWizardModel] = useState<string>(PRINTER_MODELS[1])
  const [wizardPort, setWizardPort] = useState<string>(PRINTER_PORTS[0])

  const [inspectPrinterId, setInspectPrinterId] = useState<string | null>(null)
  const [testAlert, setTestAlert] = useState<string | null>(null)

  useEffect(() => {
    savePrinters(printers)
  }, [printers])

  const selectedPrinter = printers.find((p) => p.id === selectedId) ?? null
  const inspectedPrinter = printers.find((p) => p.id === inspectPrinterId) ?? null

  const setDefaultPrinter = (id: string) => {
    setPrinters((prev) => prev.map((p) => ({ ...p, isDefault: p.id === id })))
    playSound('ding')
  }

  const deletePrinter = (id: string) => {
    setPrinters((prev) => {
      const next = prev.filter((p) => p.id !== id)
      if (next.length > 0 && !next.some((p) => p.isDefault)) {
        next[0] = { ...next[0], isDefault: true }
      }
      return next
    })
    if (selectedId === id) setSelectedId(null)
    if (inspectPrinterId === id) setInspectPrinterId(null)
  }

  const handleInstallPrinter = () => {
    const id = `prt-${Date.now()}`
    const suffixCount = printers.filter((p) => p.name.startsWith(wizardModel)).length
    const finalName = suffixCount > 0 ? `${wizardModel} (${suffixCount + 1})` : wizardModel
    setPrinters((prev) => [
      ...prev,
      { id, name: finalName, port: wizardPort, isDefault: prev.length === 0 },
    ])
    setWizardOpen(false)
    setSelectedId(id)
    setFocusedId(id)
    playSound('chimes')
  }

  const handleTestPrint = (printer: PrinterEntry) => {
    playSound('chimes')
    setTestAlert(t('printers.testPageDone', { name: printer.name, port: printer.port }))
  }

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
      key: 'printers',
      label: t('computer.printers'),
      iconSrc: '/icons/folder-printers-small.png',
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
      key: 'control-panel',
      label: t('computer.controlPanel'),
      iconSrc: '/icons/control-panel.png',
      onSelect: () => openApp('control-panel'),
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
          disabled: !selectedId,
          onSelect: () => {
            if (selectedId === 'add-printer') setWizardOpen(true)
            else if (selectedPrinter) setInspectPrinterId(selectedPrinter.id)
          },
        },
        {
          label: t('printers.setDefault'),
          disabled: !selectedPrinter || selectedPrinter.isDefault,
          onSelect: () => {
            if (selectedPrinter) setDefaultPrinter(selectedPrinter.id)
          },
        },
        {
          label: t('printers.printTest'),
          disabled: !selectedPrinter,
          onSelect: () => {
            if (selectedPrinter) handleTestPrint(selectedPrinter)
          },
        },
        { type: 'divider' },
        {
          label: t('ctx.delete'),
          disabled: !selectedPrinter,
          onSelect: () => {
            if (selectedPrinter) deletePrinter(selectedPrinter.id)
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

  const modelOptions: Win95SelectOption<string>[] = PRINTER_MODELS.map((m) => ({
    value: m,
    label: m,
  }))
  const portOptions: Win95SelectOption<string>[] = PRINTER_PORTS.map((port) => ({
    value: port,
    label: port,
  }))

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
            disabled={!selectedPrinter}
            onClick={() => {
              if (selectedPrinter) deletePrinter(selectedPrinter.id)
            }}
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="properties" />}
            label={t('explorer.tbProperties')}
            disabled={!selectedPrinter}
            onClick={() => {
              if (selectedPrinter) setInspectPrinterId(selectedPrinter.id)
            }}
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
          iconSrc="/icons/folder-printers-small.png"
          text={t('computer.printers')}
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
        {viewMode === 'details' ? (
          <>
            <div className="w95-details-header">
              <span className="w95-bevel-out">{t('menu.colName')}</span>
              <span className="w95-bevel-out">{t('menu.colDesc')}</span>
            </div>
            <div className="w95-details-body">
              <button
                type="button"
                className={`w95-details-row${selectedId === 'add-printer' ? ' w95-details-row--selected' : ''}`}
                onMouseDown={(e) => {
                  e.stopPropagation()
                  setSelectedId('add-printer')
                  setFocusedId('add-printer')
                }}
                onDoubleClick={() => setWizardOpen(true)}
              >
                <span className="w95-details-row__name">
                  <img src="/icons/folder-printers-small.png" alt="" width={16} height={16} draggable={false} />
                  <span>{t('printers.addPrinter')}</span>
                </span>
                <span className="w95-details-row__desc">{t('printers.wizardTitle')}</span>
              </button>
              {printers.map((printer) => (
                <button
                  key={printer.id}
                  type="button"
                  className={`w95-details-row${selectedId === printer.id ? ' w95-details-row--selected' : ''}`}
                  onMouseDown={(e) => {
                    e.stopPropagation()
                    setSelectedId(printer.id)
                    setFocusedId(printer.id)
                  }}
                  onDoubleClick={() => setInspectPrinterId(printer.id)}
                >
                  <span className="w95-details-row__name">
                    <img src="/icons/printer.png" alt="" width={16} height={16} draggable={false} />
                    <span>{printer.name}</span>
                  </span>
                  <span className="w95-details-row__desc">
                    {printer.port} · {t('printers.statusReady')}
                    {printer.isDefault ? ` (${t('printers.defaultBadge')})` : ''}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : viewMode === 'small' ? (
          <div className="w95-icon-list-small">
            <button
              type="button"
              className={`w95-small-icon${selectedId === 'add-printer' ? ' w95-small-icon--selected' : ''}`}
              onMouseDown={(e) => {
                e.stopPropagation()
                setSelectedId('add-printer')
                setFocusedId('add-printer')
              }}
              onDoubleClick={() => setWizardOpen(true)}
            >
              <img src="/icons/folder-printers-small.png" alt="" width={16} height={16} draggable={false} />
              <span>{t('printers.addPrinter')}</span>
            </button>
            {printers.map((printer) => (
              <button
                key={printer.id}
                type="button"
                className={`w95-small-icon${selectedId === printer.id ? ' w95-small-icon--selected' : ''}`}
                onMouseDown={(e) => {
                  e.stopPropagation()
                  setSelectedId(printer.id)
                  setFocusedId(printer.id)
                }}
                onDoubleClick={() => setInspectPrinterId(printer.id)}
              >
                <img src="/icons/printer.png" alt="" width={16} height={16} draggable={false} />
                <span>{printer.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="w95-icon-grid">
            <button
              type="button"
              className={`w95-grid-icon${selectedId === 'add-printer' ? ' w95-grid-icon--selected' : ''}${focusedId === 'add-printer' ? ' w95-grid-icon--focused' : ''}`}
              onMouseDown={(e) => {
                e.stopPropagation()
                setSelectedId('add-printer')
                setFocusedId('add-printer')
              }}
              onDoubleClick={() => setWizardOpen(true)}
            >
              <span
                className="w95-icon-glyph"
                style={{ '--w95-icon-mask': 'url("/icons/folder-printers.png")' } as CSSProperties}
              >
                <img src="/icons/folder-printers.png" alt="" width={32} height={32} draggable={false} />
              </span>
              <Win95IconLabel text={t('printers.addPrinter')} className="w95-grid-icon__label" />
            </button>

            {printers.map((printer) => (
              <button
                key={printer.id}
                type="button"
                className={`w95-grid-icon${selectedId === printer.id ? ' w95-grid-icon--selected' : ''}${focusedId === printer.id ? ' w95-grid-icon--focused' : ''}`}
                onMouseDown={(e) => {
                  e.stopPropagation()
                  setSelectedId(printer.id)
                  setFocusedId(printer.id)
                }}
                onDoubleClick={() => setInspectPrinterId(printer.id)}
              >
                <span
                  className="w95-icon-glyph"
                  style={{ '--w95-icon-mask': 'url("/icons/printer.png")' } as CSSProperties}
                >
                  <img src="/icons/printer.png" alt="" width={32} height={32} draggable={false} />
                  {printer.isDefault ? (
                    <span className="w95-printer-default-badge" title={t('printers.defaultBadge')}>
                      <Win95CheckGlyph />
                    </span>
                  ) : null}
                </span>
                <Win95IconLabel text={printer.name} className="w95-grid-icon__label" />
              </button>
            ))}
          </div>
        )}
      </div>

      {showStatusBar ? (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">
            {t('status.objects', { count: printers.length + 1 })}
          </div>
          {selectedPrinter ? (
            <div className="w95-statusbar__pane w95-tray">
              {selectedPrinter.port}
              {selectedPrinter.isDefault ? ` · ${t('printers.defaultBadge')}` : ''}
            </div>
          ) : null}
          <Win95ShellStatusZone label={t('app.computer.title')} />
        </div>
      ) : null}

      {/* Add Printer Wizard Modal */}
      {wizardOpen
        ? createPortal(
            <Win95Dialog
              title={t('printers.wizardTitle')}
              dialogClassName="w95-printer-dialog"
              bodyClassName="w95-printer-dialog__body"
              onClose={() => setWizardOpen(false)}
            >
              <div className="w95-printer-dialog__top">
                <img src="/icons/printer.png" alt="" width={32} height={32} draggable={false} />
                <p className="w95-mouse-desc">{t('printers.wizardIntro')}</p>
              </div>
              <div className="w95-net-form">
                <span>{t('printers.modelLabel')}</span>
                <Win95Select
                  aria-label={t('printers.modelLabel')}
                  value={wizardModel}
                  options={modelOptions}
                  width="100%"
                  onChange={setWizardModel}
                />
                <span>{t('printers.portLabel')}</span>
                <Win95Select
                  aria-label={t('printers.portLabel')}
                  value={wizardPort}
                  options={portOptions}
                  width="100%"
                  onChange={setWizardPort}
                />
              </div>
              <div className="w95-printer-dialog__actions">
                <Win95Button className="w95-btn--default" onClick={handleInstallPrinter}>
                  {t('printers.btnInstall')}
                </Win95Button>
                <Win95Button onClick={() => setWizardOpen(false)}>
                  {t('common.cancel')}
                </Win95Button>
              </div>
            </Win95Dialog>,
            document.body,
          )
        : null}

      {/* Printer Queue / Details Modal */}
      {inspectedPrinter
        ? createPortal(
            <Win95Dialog
              title={inspectedPrinter.name}
              dialogClassName="w95-printer-dialog"
              bodyClassName="w95-printer-dialog__body"
              onClose={() => setInspectPrinterId(null)}
            >
              <div className="w95-printer-dialog__top">
                <img src="/icons/printer.png" alt="" width={32} height={32} draggable={false} />
                <div>
                  <div>
                    <strong>{inspectedPrinter.name}</strong>
                  </div>
                  <div className="w95-mouse-hint">
                    {t('printers.portLabel')} {inspectedPrinter.port} · {t('printers.statusReady')}
                  </div>
                </div>
              </div>
              <div className="w95-printer-queue w95-bevel-in">
                <div className="w95-printer-queue__empty">{t('printers.queueEmpty')}</div>
              </div>
              <div className="w95-printer-dialog__actions">
                <Win95Button onClick={() => handleTestPrint(inspectedPrinter)}>
                  {t('printers.printTest')}
                </Win95Button>
                {!inspectedPrinter.isDefault ? (
                  <Win95Button onClick={() => setDefaultPrinter(inspectedPrinter.id)}>
                    {t('printers.setDefault')}
                  </Win95Button>
                ) : null}
                <Win95Button
                  className="w95-btn--default"
                  onClick={() => setInspectPrinterId(null)}
                >
                  {t('common.close')}
                </Win95Button>
              </div>
            </Win95Dialog>,
            document.body,
          )
        : null}

      {testAlert ? (
        <Win95Alert
          title={t('app.printers.title')}
          message={testAlert}
          type="info"
          onClose={() => setTestAlert(null)}
        />
      ) : null}
    </div>
  )
}
