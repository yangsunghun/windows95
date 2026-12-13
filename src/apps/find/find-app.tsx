import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { Win95Tab, Win95TabBody, Win95Tabs } from '../../components/win95-tabs'
import { iconSrcForFsNode } from '../../fs/fs-launch'
import { useFs } from '../../fs/use-fs'
import { useI18n } from '../../i18n/use-i18n'
import { scheduleWithBusy } from '../../lib/busy-cursor'
import type { AppWindowProps } from '../types'

type FindResult =
  | { kind: 'app'; id: string; title: string; iconSrc: string; detail: string }
  | { kind: 'file'; id: string; title: string; iconSrc: string; detail: string }

export function FindApp({ close, openApp, openFsNode, installedApps }: AppWindowProps) {
  const { t } = useI18n()
  const { searchNodes } = useFs()
  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [hasSearched, setHasSearched] = useState(true)
  const [searching, setSearching] = useState(false)
  const cancelSearchRef = useRef<(() => void) | null>(null)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [showStatusBar, setShowStatusBar] = useState(true)

  useEffect(() => {
    return () => cancelSearchRef.current?.()
  }, [])

  const results = useMemo((): FindResult[] => {
    if (!hasSearched) return []
    const needle = submittedQuery.trim().toLowerCase()

    const appHits: FindResult[] = installedApps
      .filter((app) => {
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
      .map((app) => ({
        kind: 'app' as const,
        id: app.id,
        title: t(app.titleKey),
        iconSrc: app.smallIconSrc ?? app.iconSrc,
        detail: app.id,
      }))

    const fileHits: FindResult[] = searchNodes(submittedQuery).map((hit) => ({
      kind: 'file' as const,
      id: hit.node.id,
      title: hit.node.name,
      iconSrc: iconSrcForFsNode(hit.node),
      detail: hit.pathLabel,
    }))

    return [...fileHits, ...appHits]
  }, [hasSearched, installedApps, searchNodes, submittedQuery, t])

  const onSearch = (event: FormEvent) => {
    event.preventDefault()
    cancelSearchRef.current?.()
    const nextQuery = query
    setSearching(true)
    cancelSearchRef.current = scheduleWithBusy('wait', 480, () => {
      cancelSearchRef.current = null
      setSubmittedQuery(nextQuery)
      setHasSearched(true)
      setSearching(false)
    })
  }

  const onReset = useCallback(() => {
    cancelSearchRef.current?.()
    cancelSearchRef.current = null
    setSearching(false)
    setQuery('')
    setSubmittedQuery('')
    setSelectedKey(null)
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
            disabled: !selectedKey,
            onSelect: () => {
              if (!selectedKey) return
              const hit = results.find((row) => row.id === selectedKey)
              if (!hit) return
              if (hit.kind === 'file') openFsNode(hit.id)
              else openApp(hit.id)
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
              if (results[0]) setSelectedKey(results[0].id)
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
    [close, onReset, openApp, openFsNode, results, selectedKey, showStatusBar, t],
  )

  return (
    <div className="w95-shell-app">
      <Win95Menubar menus={menus} />

      <form className="w95-find-top" onSubmit={onSearch}>
        <div className="w95-find-fields">
          <Win95Tabs value="name" onChange={() => {}}>
            <Win95Tab value="name">{t('find.tabName')}</Win95Tab>
          </Win95Tabs>
          <Win95TabBody>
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
          </Win95TabBody>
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
          <span className="w95-bevel-out">{t('find.colLocation')}</span>
        </div>
        <div className="w95-find-results__body">
          {results.length === 0 ? (
            <p className="w95-find-results__empty">{t('find.emptyResult')}</p>
          ) : (
            results.map((row) => (
              <button
                key={`${row.kind}:${row.id}`}
                type="button"
                className={`w95-find-result-row${selectedKey === row.id ? ' w95-find-result-row--selected' : ''}`}
                onClick={() => setSelectedKey(row.id)}
                onDoubleClick={() => {
                  if (row.kind === 'file') openFsNode(row.id)
                  else openApp(row.id)
                }}
              >
                <span className="w95-find-result-row__name">
                  <img src={row.iconSrc} alt="" width={16} height={16} draggable={false} />
                  <span>{row.title}</span>
                </span>
                <span>{row.detail}</span>
              </button>
            ))
          )}
        </div>
      </div>

      {showStatusBar ? (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">
            {searching
              ? t('find.searching')
              : t('find.foundCount', { count: results.length })}
          </div>
        </div>
      ) : null}
    </div>
  )
}
