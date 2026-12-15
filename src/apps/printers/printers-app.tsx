import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Win95Alert } from '../../components/win95-alert'
import { Win95Button } from '../../components/win95-button'
import { Win95IconLabel } from '../../components/win95-icon-label'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { Win95Select, type Win95SelectOption } from '../../components/win95-select'
import { useI18n } from '../../i18n/use-i18n'
import { playSound } from '../../lib/sound-engine'
import type { AppWindowProps } from '../types'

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
    if (!Array.isArray(parsed)) return DEFAULT_PRINTERS
    return parsed.filter(
      (p): p is PrinterEntry =>
        p &&
        typeof p.id === 'string' &&
        typeof p.name === 'string' &&
        typeof p.port === 'string',
    )
  } catch {
    return DEFAULT_PRINTERS
  }
}

function savePrinters(list: readonly PrinterEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    // ignore
  }
}

export function PrintersApp({ close, openApp }: AppWindowProps) {
  const { t } = useI18n()
  const [printers, setPrinters] = useState<PrinterEntry[]>(loadPrinters)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [showStatusBar, setShowStatusBar] = useState(true)

  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardModel, setWizardModel] = useState<string>(PRINTER_MODELS[1])
  const [wizardPort, setWizardPort] = useState<string>('LPT1:')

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

  const menus = useMemo<MenubarMenu[]>(
    () => [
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
        id: 'view',
        label: t('menu.view'),
        items: [
          {
            label: t('menu.statusBar'),
            checked: showStatusBar,
            onSelect: () => setShowStatusBar((s) => !s),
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [close, openApp, selectedId, selectedPrinter, showStatusBar, t],
  )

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
      <Win95Menubar menus={menus} />

      <div
        className="w95-explorer-view w95-bevel-in"
        onMouseDown={(e) => {
          if (!e.currentTarget.closest('.w95-window--inactive')) setSelectedId(null)
        }}
        role="presentation"
      >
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
                {printer.isDefault && (
                  <span className="w95-printer-default-badge" title={t('printers.defaultBadge')}>
                    ✓
                  </span>
                )}
              </span>
              <Win95IconLabel text={printer.name} className="w95-grid-icon__label" />
            </button>
          ))}
        </div>
      </div>

      {showStatusBar && (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">
            {t('status.objects', { count: printers.length + 1 })}
          </div>
          {selectedPrinter && (
            <div className="w95-statusbar__pane w95-tray">
              {selectedPrinter.port}
              {selectedPrinter.isDefault ? ` · ${t('printers.defaultBadge')}` : ''}
            </div>
          )}
        </div>
      )}

      {/* Add Printer Wizard Modal */}
      {wizardOpen && (
        <div className="w95-modal-backdrop" onMouseDown={(e) => e.stopPropagation()}>
          <div className="w95-dialog w95-window-frame w95-printer-dialog" role="dialog" aria-modal="true">
            <div className="w95-titlebar">
              <div className="w95-titlebar__title">
                <img src="/icons/folder-printers-small.png" alt="" width={16} height={16} />
                <span>{t('printers.wizardTitle')}</span>
              </div>
              <div className="w95-titlebar__controls">
                <button
                  type="button"
                  className="w95-titlebtn w95-bevel-out"
                  aria-label={t('common.close')}
                  onClick={() => setWizardOpen(false)}
                >
                  ×
                </button>
              </div>
            </div>
            <div className="w95-printer-dialog__body">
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
            </div>
          </div>
        </div>
      )}

      {/* Printer Queue / Details Modal */}
      {inspectedPrinter && (
        <div className="w95-modal-backdrop" onMouseDown={(e) => e.stopPropagation()}>
          <div className="w95-dialog w95-window-frame w95-printer-dialog" role="dialog" aria-modal="true">
            <div className="w95-titlebar">
              <div className="w95-titlebar__title">
                <img src="/icons/folder-printers-small.png" alt="" width={16} height={16} />
                <span>{inspectedPrinter.name}</span>
              </div>
              <div className="w95-titlebar__controls">
                <button
                  type="button"
                  className="w95-titlebtn w95-bevel-out"
                  aria-label={t('common.close')}
                  onClick={() => setInspectPrinterId(null)}
                >
                  ×
                </button>
              </div>
            </div>
            <div className="w95-printer-dialog__body">
              <div className="w95-printer-dialog__top">
                <img src="/icons/printer.png" alt="" width={32} height={32} draggable={false} />
                <div>
                  <div><strong>{inspectedPrinter.name}</strong></div>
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
                {!inspectedPrinter.isDefault && (
                  <Win95Button onClick={() => setDefaultPrinter(inspectedPrinter.id)}>
                    {t('printers.setDefault')}
                  </Win95Button>
                )}
                <Win95Button
                  className="w95-btn--default"
                  onClick={() => setInspectPrinterId(null)}
                >
                  {t('common.close')}
                </Win95Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {testAlert && (
        <Win95Alert
          title={t('app.printers.title')}
          message={testAlert}
          type="info"
          onClose={() => setTestAlert(null)}
        />
      )}
    </div>
  )
}
