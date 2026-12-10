import { useMemo, useState, type FormEvent } from 'react'
import { Win95Button } from '../../components/win95-button'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

export function FindApp({ openApp, installedApps }: AppWindowProps) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [hasSearched, setHasSearched] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)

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

  const onReset = () => {
    setQuery('')
    setSubmittedQuery('')
    setSelectedId(null)
    setHasSearched(false)
  }

  return (
    <div className="w95-shell-app">
      <div className="w95-menubar">
        <span className="w95-menubar__item">{t('menu.file')}</span>
        <span className="w95-menubar__item">{t('menu.edit')}</span>
        <span className="w95-menubar__item">{t('menu.view')}</span>
        <span className="w95-menubar__item">{t('menu.help')}</span>
      </div>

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

      <div className="w95-statusbar">
        <div className="w95-statusbar__pane w95-tray">
          {t('find.foundCount', { count: results.length })}
        </div>
      </div>
    </div>
  )
}
