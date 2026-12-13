import { useCallback, useEffect, useMemo, useState } from 'react'
import { Win95Alert } from '../../components/win95-alert'
import { Win95Button } from '../../components/win95-button'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { Win95Tab, Win95TabBody, Win95Tabs } from '../../components/win95-tabs'
import { useI18n } from '../../i18n/use-i18n'
import { playSound } from '../../lib/sound-engine'
import type { AppWindowProps } from '../types'
import {
  HELP_BOOKS,
  HELP_GLOSSARY,
  HELP_TOPICS,
  HELP_TOPICS_BY_ID,
  loadHelpBookmarks,
  saveHelpBookmarks,
  type HelpTopic,
} from './help-data'

type TopicsTabId = 'contents' | 'index' | 'find'
type HelpFontSize = 'small' | 'normal' | 'large'

type TreeItem =
  | { kind: 'book'; id: string }
  | { kind: 'topic'; id: string }

function TreeIcon({ variant }: { variant: 'closed' | 'open' | 'topic' }) {
  const offset = variant === 'closed' ? 0 : variant === 'open' ? -20 : -40
  return (
    <span
      className="w95-help-tree-sprite"
      style={{ backgroundPosition: `${offset}px 0` }}
      aria-hidden="true"
    />
  )
}

function ShortcutArrowGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
      <path
        d="M2 9 L2 6 L7 6 L7 3 L10 6.5 L7 10 L7 7.5 L3.5 7.5 L3.5 9 Z"
        fill="#000080"
      />
    </svg>
  )
}

export function HelpApp({ close, openApp, setTitle }: AppWindowProps) {
  const { locale, t } = useI18n()
  const isKo = locale === 'ko'

  const [mode, setMode] = useState<'topics' | 'viewer'>('topics')
  const [topicsTab, setTopicsTab] = useState<TopicsTabId>('contents')

  const [expandedBooks, setExpandedBooks] = useState<Set<string>>(
    () => new Set(['getting-started']),
  )
  const [selectedTree, setSelectedTree] = useState<TreeItem>({ kind: 'topic', id: 'tour' })

  const [indexQuery, setIndexQuery] = useState('')
  const [selectedIndexKey, setSelectedIndexKey] = useState<string>('')

  const [findQuery, setFindQuery] = useState('')
  const [selectedFindId, setSelectedFindId] = useState<string>('tour')

  const [history, setHistory] = useState<string[]>(['tour'])
  const [historyIdx, setHistoryIdx] = useState(0)
  const [activeGlossaryId, setActiveGlossaryId] = useState<string | null>(null)
  const [fontSize, setFontSize] = useState<HelpFontSize>('normal')
  const [bookmarks, setBookmarks] = useState<string[]>(loadHelpBookmarks)
  const [alertState, setAlertState] = useState<{ title: string; message: string } | null>(null)

  const currentTopicId = history[historyIdx] ?? 'tour'
  const currentTopic: HelpTopic = HELP_TOPICS_BY_ID[currentTopicId] ?? HELP_TOPICS[0]
  const currentTopicIndex = HELP_TOPICS.findIndex((item) => item.id === currentTopic.id)

  useEffect(() => {
    saveHelpBookmarks(bookmarks)
  }, [bookmarks])

  useEffect(() => {
    if (mode === 'topics') {
      setTitle(t('help.topicsWindowTitle'))
    } else {
      setTitle(t('app.help.title'))
    }
  }, [mode, setTitle, t])

  const openTopic = useCallback((topicId: string) => {
    if (!(topicId in HELP_TOPICS_BY_ID)) return
    setActiveGlossaryId(null)
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIdx + 1)
      if (sliced[sliced.length - 1] === topicId) return sliced
      return [...sliced, topicId]
    })
    setHistoryIdx((prev) => {
      const base = Math.min(prev, history.length - 1)
      return history[base] === topicId ? base : base + 1
    })
    setMode('viewer')
  }, [history, historyIdx])

  const toggleBook = useCallback((bookId: string) => {
    setExpandedBooks((prev) => {
      const next = new Set(prev)
      if (next.has(bookId)) next.delete(bookId)
      else next.add(bookId)
      return next
    })
  }, [])

  // Build clean alphabetical index entries (Win95 style: concise keyword, disambiguated only on collision)
  const allIndexEntries = useMemo(() => {
    const raw: { kw: string; topicId: string; title: string }[] = []
    const counts = new Map<string, number>()

    for (const topic of HELP_TOPICS) {
      const title = isKo ? topic.titleKo : topic.titleEn
      const kws = isKo ? topic.keywordsKo : topic.keywordsEn
      for (const kw of kws) {
        const norm = kw.toLowerCase()
        counts.set(norm, (counts.get(norm) ?? 0) + 1)
        raw.push({ kw, topicId: topic.id, title })
      }
    }

    const entries = raw.map(({ kw, topicId, title }) => {
      const isDuplicate = (counts.get(kw.toLowerCase()) ?? 0) > 1
      return {
        key: `${topicId}::${kw}`,
        label: isDuplicate ? `${kw} (${title})` : kw,
        topicId,
      }
    })

    return entries.sort((a, b) => a.label.localeCompare(b.label, isKo ? 'ko' : 'en'))
  }, [isKo])

  const filteredIndex = useMemo(() => {
    const q = indexQuery.trim().toLowerCase()
    if (!q) return allIndexEntries
    return allIndexEntries.filter((e) => e.label.toLowerCase().includes(q))
  }, [allIndexEntries, indexQuery])

  const effectiveIndexEntry =
    filteredIndex.find((e) => e.key === selectedIndexKey) ?? filteredIndex[0] ?? null

  const findResults = useMemo(() => {
    const q = findQuery.trim().toLowerCase()
    if (!q) return HELP_TOPICS
    return HELP_TOPICS.filter((topic) => {
      const haystack = [
        topic.titleKo,
        topic.titleEn,
        topic.summaryKo,
        topic.summaryEn,
        ...topic.stepsKo,
        ...topic.stepsEn,
        ...topic.keywordsKo,
        ...topic.keywordsEn,
        topic.tipKo ?? '',
        topic.tipEn ?? '',
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [findQuery])

  const effectiveFindTopic =
    findResults.find((item) => item.id === selectedFindId) ?? findResults[0] ?? null

  const handlePrimaryAction = () => {
    if (topicsTab === 'contents') {
      if (selectedTree.kind === 'book') {
        toggleBook(selectedTree.id)
      } else {
        openTopic(selectedTree.id)
      }
      return
    }
    if (topicsTab === 'index') {
      if (effectiveIndexEntry) openTopic(effectiveIndexEntry.topicId)
      return
    }
    if (effectiveFindTopic) {
      openTopic(effectiveFindTopic.id)
    }
  }

  const handleCopyTopic = useCallback(() => {
    const title = isKo ? currentTopic.titleKo : currentTopic.titleEn
    const summary = isKo ? currentTopic.summaryKo : currentTopic.summaryEn
    const steps = isKo ? currentTopic.stepsKo : currentTopic.stepsEn
    const text = [title, '', summary, '', ...steps.map((s, i) => `${i + 1}. ${s}`)].join('\n')
    void navigator.clipboard?.writeText(text).catch(() => {})
    playSound('ding')
  }, [currentTopic, isKo])

  const handlePrint = useCallback(() => {
    setAlertState({
      title: t('help.printTitle'),
      message: t('help.printMessage'),
    })
  }, [t])

  const isBookmarked = bookmarks.includes(currentTopic.id)
  const toggleBookmark = useCallback(() => {
    setBookmarks((prev) =>
      prev.includes(currentTopic.id)
        ? prev.filter((id) => id !== currentTopic.id)
        : [...prev, currentTopic.id],
    )
    playSound('ding')
  }, [currentTopic.id])

  const viewerMenus: MenubarMenu[] = [
    {
      id: 'file',
      label: t('menu.file'),
      items: [
        { label: t('help.menuTopics'), onSelect: () => setMode('topics') },
        { label: t('help.btnPrint'), onSelect: handlePrint },
        { type: 'divider' },
        { label: t('menu.exit'), onSelect: close },
      ],
    },
    {
      id: 'edit',
      label: t('menu.edit'),
      items: [
        { label: t('menu.copy'), shortcut: 'Ctrl+C', onSelect: handleCopyTopic },
      ],
    },
    {
      id: 'bookmark',
      label: t('help.menuBookmark'),
      items: [
        {
          label: isBookmarked ? t('help.bookmarkRemove') : t('help.bookmarkAdd'),
          onSelect: toggleBookmark,
        },
        ...(bookmarks.length > 0
          ? [
              { type: 'divider' as const },
              ...bookmarks.map((id) => {
                const topic = HELP_TOPICS_BY_ID[id]
                return {
                  label: topic ? (isKo ? topic.titleKo : topic.titleEn) : id,
                  checked: id === currentTopic.id,
                  onSelect: () => openTopic(id),
                }
              }),
            ]
          : []),
      ],
    },
    {
      id: 'options',
      label: t('help.menuOptions'),
      items: [
        {
          label: t('help.fontSmall'),
          checked: fontSize === 'small',
          onSelect: () => setFontSize('small'),
        },
        {
          label: t('help.fontNormal'),
          checked: fontSize === 'normal',
          onSelect: () => setFontSize('normal'),
        },
        {
          label: t('help.fontLarge'),
          checked: fontSize === 'large',
          onSelect: () => setFontSize('large'),
        },
      ],
    },
    {
      id: 'help',
      label: t('menu.help'),
      items: [
        {
          label: t('help.menuAbout'),
          onSelect: () =>
            setAlertState({
              title: t('help.aboutTitle'),
              message: t('help.aboutMessage'),
            }),
        },
      ],
    },
  ]

  const primaryLabel =
    topicsTab === 'contents' && selectedTree.kind === 'book'
      ? expandedBooks.has(selectedTree.id)
        ? t('help.btnCloseBook')
        : t('help.btnOpenBook')
      : t('help.btnDisplay')

  const primaryDisabled =
    (topicsTab === 'index' && !effectiveIndexEntry) ||
    (topicsTab === 'find' && !effectiveFindTopic)

  return (
    <div className="w95-help">
      {mode === 'topics' ? (
        <div className="w95-help-topics">
          <div className="w95-help-tabs-wrap">
            <Win95Tabs
              value={topicsTab}
              onChange={(id) => setTopicsTab(id)}
            >
              <Win95Tab value="contents">{t('help.tabContents')}</Win95Tab>
              <Win95Tab value="index">{t('help.tabIndex')}</Win95Tab>
              <Win95Tab value="find">{t('help.tabFind')}</Win95Tab>
            </Win95Tabs>
            <Win95TabBody className="w95-help-tab-body">
              {topicsTab === 'contents' && (
                <div className="w95-help-pane">
                  <p className="w95-help-prompt">{t('help.contentsPrompt')}</p>
                  <div className="w95-help-tree w95-bevel-in" role="tree">
                    {HELP_BOOKS.map((book) => {
                      const open = expandedBooks.has(book.id)
                      const isBookSelected =
                        selectedTree.kind === 'book' && selectedTree.id === book.id
                      const bookTopics = HELP_TOPICS.filter((item) => item.bookId === book.id)
                      return (
                        <div key={book.id} className="w95-help-book-group">
                          <button
                            type="button"
                            className={`w95-help-tree-row${
                              isBookSelected ? ' w95-help-tree-row--selected' : ''
                            }`}
                            onClick={() => {
                              setSelectedTree({ kind: 'book', id: book.id })
                            }}
                            onDoubleClick={() => toggleBook(book.id)}
                          >
                            <TreeIcon variant={open ? 'open' : 'closed'} />
                            <span>{isKo ? book.titleKo : book.titleEn}</span>
                          </button>

                          {open && (
                            <div className="w95-help-book-children">
                              {bookTopics.map((topic) => {
                                const isTopicSelected =
                                  selectedTree.kind === 'topic' && selectedTree.id === topic.id
                                return (
                                  <button
                                    key={topic.id}
                                    type="button"
                                    className={`w95-help-tree-row w95-help-tree-row--child${
                                      isTopicSelected ? ' w95-help-tree-row--selected' : ''
                                    }`}
                                    onClick={() =>
                                      setSelectedTree({ kind: 'topic', id: topic.id })
                                    }
                                    onDoubleClick={() => openTopic(topic.id)}
                                  >
                                    <TreeIcon variant="topic" />
                                    <span>{isKo ? topic.titleKo : topic.titleEn}</span>
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {topicsTab === 'index' && (
                <div className="w95-help-pane">
                  <label htmlFor="w95-help-idx-input" className="w95-help-prompt">
                    {t('help.indexStep1')}
                  </label>
                  <input
                    id="w95-help-idx-input"
                    type="text"
                    className="w95-input w95-bevel-in w95-help-search-input"
                    value={indexQuery}
                    onChange={(e) => setIndexQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && effectiveIndexEntry) {
                        openTopic(effectiveIndexEntry.topicId)
                      }
                    }}
                  />
                  <div className="w95-help-prompt">{t('help.indexStep2')}</div>
                  <div className="w95-help-tree w95-bevel-in" role="listbox">
                    {filteredIndex.length === 0 ? (
                      <div className="w95-help-empty">{t('help.noResults')}</div>
                    ) : (
                      filteredIndex.map((entry) => {
                        const selected = effectiveIndexEntry?.key === entry.key
                        return (
                          <button
                            key={entry.key}
                            type="button"
                            className={`w95-help-tree-row${
                              selected ? ' w95-help-tree-row--selected' : ''
                            }`}
                            onClick={() => setSelectedIndexKey(entry.key)}
                            onDoubleClick={() => openTopic(entry.topicId)}
                          >
                            <span>{entry.label}</span>
                          </button>
                        )
                      })
                    )}
                  </div>
                </div>
              )}

              {topicsTab === 'find' && (
                <div className="w95-help-pane">
                  <label htmlFor="w95-help-find-input" className="w95-help-prompt">
                    {t('help.findStep1')}
                  </label>
                  <input
                    id="w95-help-find-input"
                    type="text"
                    className="w95-input w95-bevel-in w95-help-search-input"
                    value={findQuery}
                    placeholder={t('help.findPlaceholder')}
                    onChange={(e) => setFindQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && effectiveFindTopic) {
                        openTopic(effectiveFindTopic.id)
                      }
                    }}
                  />
                  <div className="w95-help-prompt">
                    {t('help.findMatches', { count: findResults.length })}
                  </div>
                  <div className="w95-help-tree w95-bevel-in" role="listbox">
                    {findResults.length === 0 ? (
                      <div className="w95-help-empty">{t('help.noResults')}</div>
                    ) : (
                      findResults.map((topic) => {
                        const selected = effectiveFindTopic?.id === topic.id
                        return (
                          <button
                            key={topic.id}
                            type="button"
                            className={`w95-help-tree-row w95-help-find-row${
                              selected ? ' w95-help-tree-row--selected' : ''
                            }`}
                            onClick={() => setSelectedFindId(topic.id)}
                            onDoubleClick={() => openTopic(topic.id)}
                          >
                            <TreeIcon variant="topic" />
                            <div className="w95-help-find-text">
                              <div className="w95-help-find-title">
                                {isKo ? topic.titleKo : topic.titleEn}
                              </div>
                              <div className="w95-help-find-snippet">
                                {isKo ? topic.summaryKo : topic.summaryEn}
                              </div>
                            </div>
                          </button>
                        )
                      })
                    )}
                  </div>
                </div>
              )}
            </Win95TabBody>
          </div>

          <div className="w95-help-dialog-actions">
            <Win95Button
              className="w95-btn--default"
              disabled={primaryDisabled}
              onClick={handlePrimaryAction}
            >
              {primaryLabel}
            </Win95Button>
            <Win95Button onClick={handlePrint}>{t('help.btnPrint')}</Win95Button>
            <Win95Button onClick={close}>{t('common.cancel')}</Win95Button>
          </div>
        </div>
      ) : (
        <div className="w95-help-viewer">
          <Win95Menubar menus={viewerMenus} />

          <div className="w95-help-toolbar">
            <Win95Button className="w95-help-toolbtn" onClick={() => setMode('topics')}>
              {t('help.btnTopics')}
            </Win95Button>
            <Win95Button
              className="w95-help-toolbtn"
              disabled={historyIdx <= 0}
              onClick={() => {
                setActiveGlossaryId(null)
                setHistoryIdx((idx) => Math.max(0, idx - 1))
              }}
            >
              {t('help.btnBack')}
            </Win95Button>
            <Win95Button
              className="w95-help-toolbtn"
              disabled={currentTopicIndex <= 0}
              onClick={() => {
                if (currentTopicIndex > 0) {
                  openTopic(HELP_TOPICS[currentTopicIndex - 1].id)
                }
              }}
            >
              &lt;&lt;
            </Win95Button>
            <Win95Button
              className="w95-help-toolbtn"
              disabled={currentTopicIndex < 0 || currentTopicIndex >= HELP_TOPICS.length - 1}
              onClick={() => {
                if (currentTopicIndex >= 0 && currentTopicIndex < HELP_TOPICS.length - 1) {
                  openTopic(HELP_TOPICS[currentTopicIndex + 1].id)
                }
              }}
            >
              &gt;&gt;
            </Win95Button>
            <Win95Button className="w95-help-toolbtn" onClick={handlePrint}>
              {t('help.btnPrint')}
            </Win95Button>
          </div>

          <div
            className={`w95-help-doc w95-bevel-in w95-help-doc--${fontSize}`}
            onClick={() => {
              if (activeGlossaryId) setActiveGlossaryId(null)
            }}
          >
            <div className="w95-help-doc__header">
              <h2 className="w95-help-doc__title">
                {isKo ? currentTopic.titleKo : currentTopic.titleEn}
              </h2>
            </div>

            <div className="w95-help-doc__body">
              <p className="w95-help-doc__summary">
                {isKo ? currentTopic.summaryKo : currentTopic.summaryEn}
              </p>

              <ol className="w95-help-doc__steps">
                {(isKo ? currentTopic.stepsKo : currentTopic.stepsEn).map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>

              {(currentTopic.tipKo || currentTopic.tipEn) && (
                <div className="w95-help-doc__tip">
                  <strong>{t('help.tipLabel')}</strong>{' '}
                  {isKo ? currentTopic.tipKo : currentTopic.tipEn}
                </div>
              )}

              {currentTopic.action && (
                <div className="w95-help-doc__shortcut">
                  <button
                    type="button"
                    className="w95-help-shortcut-btn w95-bevel-out"
                    onClick={() =>
                      openApp(currentTopic.action!.appId, currentTopic.action!.params)
                    }
                    title={isKo ? currentTopic.action.labelKo : currentTopic.action.labelEn}
                  >
                    <ShortcutArrowGlyph />
                  </button>
                  <button
                    type="button"
                    className="w95-help-shortcut-link"
                    onClick={() =>
                      openApp(currentTopic.action!.appId, currentTopic.action!.params)
                    }
                  >
                    {isKo ? currentTopic.action.labelKo : currentTopic.action.labelEn}
                  </button>
                </div>
              )}

              {currentTopic.glossaryIds && currentTopic.glossaryIds.length > 0 && (
                <div className="w95-help-doc__section">
                  <div className="w95-help-doc__section-label">{t('help.glossaryLabel')}</div>
                  <div className="w95-help-doc__links">
                    {currentTopic.glossaryIds.map((gid) => {
                      const item = HELP_GLOSSARY[gid]
                      if (!item) return null
                      return (
                        <button
                          key={gid}
                          type="button"
                          className="w95-help-glossary-link"
                          onClick={(e) => {
                            e.stopPropagation()
                            setActiveGlossaryId((cur) => (cur === gid ? null : gid))
                          }}
                        >
                          {isKo ? item.termKo : item.termEn}
                        </button>
                      )
                    })}
                  </div>
                  {activeGlossaryId && HELP_GLOSSARY[activeGlossaryId] && (
                    <div
                      className="w95-help-glossary-popup"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="w95-help-glossary-popup__term">
                        {isKo
                          ? HELP_GLOSSARY[activeGlossaryId].termKo
                          : HELP_GLOSSARY[activeGlossaryId].termEn}
                      </div>
                      <div>
                        {isKo
                          ? HELP_GLOSSARY[activeGlossaryId].defKo
                          : HELP_GLOSSARY[activeGlossaryId].defEn}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {currentTopic.relatedIds && currentTopic.relatedIds.length > 0 && (
                <div className="w95-help-doc__section">
                  <div className="w95-help-doc__section-label">{t('help.relatedLabel')}</div>
                  <ul className="w95-help-doc__related">
                    {currentTopic.relatedIds.map((rid) => {
                      const rel = HELP_TOPICS_BY_ID[rid]
                      if (!rel) return null
                      return (
                        <li key={rid}>
                          <button
                            type="button"
                            className="w95-help-jump-link"
                            onClick={() => openTopic(rid)}
                          >
                            {isKo ? rel.titleKo : rel.titleEn}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {alertState && (
        <Win95Alert
          title={alertState.title}
          message={alertState.message}
          type="info"
          onClose={() => setAlertState(null)}
        />
      )}
    </div>
  )
}
