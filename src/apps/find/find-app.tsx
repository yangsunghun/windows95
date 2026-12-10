import { useCallback, useMemo, useState, type FormEvent } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

export function FindApp({ close, openApp, installedApps }: AppWindowProps) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [hasSearched, setHasSearched] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showStatusBar, setShowStatusBar] = useState(true)

  const results = useMemo(() => {
    if (!hasSearched) return []
    const needle = submittedQuery.trim().toLowerCase()
    return installedApps.filter((app) => {
      if (app.id === 'find') return false
      if (!needle) return true
      const title = t(app.titleKey).toLowerCase()
      const short = app.shortLabelKey ? t(app.shortLabelKey).toLowerCase() : ''
      return (
        app.id.toLowerCase().includes(needle) ||
        title.includes(needle) ||
        short.includes(needle)
      )
    })
  }, [hasSearched, installedApps, submittedQuery, t])

  const onSearch = (event: FormEvent) => {
    event.preventDefault()
    setSubmittedQuery(query)
    setHasSearched(true)
  }

  const onReset = useCallback(() => {
    setQuery('')
    setSubmittedQuery('')
    setSelectedId(null)
    setHasSearched(false)
  }, [])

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
              if (selectedId) openApp(selectedId)
            },
          },
          { label: t('menu.newSearch'), onSelect: onReset },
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
          { type: 'divider' },
          {
            label: t('menu.selectAll'),
            shortcut: 'Ctrl+A',
            disabled: results.length === 0,
            onSelect: () => {
              if (results[0]) setSelectedId(results[0].id)
            },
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
    [close, onReset, openApp, results, selectedId, showStatusBar, t],
  )

  return (
    <div className="w95-shell-app">
      <Win95Menubar menus={menus} />

      <form className="w95-find-top" onSubmit={onSearch}>
        <div className="w95-find-fields">
          <div className="w95-tabs" role="tablist">
            <div className="w95-tab w95-tab--active" role="tab" aria-selected="true">
              {t('find.tabName')}
            </div>
          </div>
          <div className="w95-tab-panel w95-window-frame">
            <div className="w95-find-row">
              <label htmlFor="w95-find-named">{t('find.namedLabel')}</label>
              <input
                id="w95-find-named"
                type="text"
                className="w95-input w95-bevel-in"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="w95-find-row">
              <span>{t('find.lookInLabel')}</span>
              <div className="w95-preview-row__value w95-bevel-in">{t('find.lookInValue')}</div>
            </div>
          </div>
        </div>

        <div className="w95-find-buttons">
          <Win95Button type="submit" className="w95-btn--default">
            {t('find.findNow')}
          </Win95Button>
          <Win95Button onClick={onReset}>{t('find.newSearch')}</Win95Button>
        </div>
      </form>

      <div className="w95-find-results w95-bevel-in">
        <div className="w95-find-results__header">
          <span className="w95-bevel-out">{t('find.colName')}</span>
          <span className="w95-bevel-out">{t('find.colId')}</span>
        </div>
        <div className="w95-find-results__body">
          {results.length === 0 ? (
            <p className="w95-find-results__empty">{t('find.emptyResult')}</p>
          ) : (
            results.map((app) => (
              <button
                key={app.id}
                type="button"
                className={`w95-find-result-row${selectedId === app.id ? ' w95-find-result-row--selected' : ''}`}
                onClick={() => setSelectedId(app.id)}
                onDoubleClick={() => openApp(app.id)}
              >
                <span className="w95-find-result-row__name">
                  <img
                    src={app.smallIconSrc ?? app.iconSrc}
                    alt=""
                    width={16}
                    height={16}
                    draggable={false}
                  />
                  <span>{t(app.titleKey)}</span>
                </span>
                <span>{app.id}</span>
              </button>
            ))
          )}
        </div>
      </div>

      {showStatusBar ? (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">
            {t('find.foundCount', { count: results.length })}
          </div>
        </div>
      ) : null}
    </div>
  )
}
