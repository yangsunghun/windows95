import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import { Win95Alert } from '../../components/win95-alert'
import { type MenubarMenu } from '../../components/win95-menubar'
import {
  Win95DropdownArrow,
  Win95Rebar,
  Win95RebarMenubarRow,
  Win95RebarSeparator,
  Win95RebarSplitButton,
  Win95RebarToolbarRow,
  Win95RebarToolButton,
  type RebarMenuItem,
} from '../../components/win95-rebar'
import { FS_FOLDER_ID } from '../../fs'
import { useFs } from '../../fs/use-fs'
import { useI18n } from '../../i18n/use-i18n'
import { beginBusy } from '../../lib/busy-cursor'
import { playSound } from '../../lib/sound-engine'
import type { AppWindowProps } from '../types'
import {
  AboutIeDialog,
  AddFavoriteDialog,
  HistoryDialog,
  OrganizeFavoritesDialog,
  ViewSourceDialog,
} from './ie-dialogs'
import {
  DEFAULT_FAVORITES,
  DOWNLOADS_URL,
  GEOCITIES_URL,
  getRetroPageMeta,
  GUESTBOOK_URL,
  HOME_URL,
  incrementHitCounter,
  KOREA_URL,
  loadFavorites,
  loadGuestbook,
  LOCAL_ROOT_URL,
  NEWS_URL,
  normalizeIeUrl,
  OFFLINE_URL,
  saveFavorites,
  saveGuestbook,
  SEARCH_URL,
  type GuestbookEntry,
  type IeFavorite,
} from './ie-storage'
import { ToolbarIcon } from './ie-throbber'
import { RetroPageView, type RetroPageContext } from './retro-sites'

type FontSizeMode = 'small' | 'medium' | 'large'

const FONT_CYCLE: readonly FontSizeMode[] = ['small', 'medium', 'large']

const QUICK_LINKS: ReadonlyArray<{ labelKey: string; url: string }> = [
  { labelKey: 'ie.link.start', url: HOME_URL },
  { labelKey: 'ie.link.yahoo', url: SEARCH_URL },
  { labelKey: 'ie.link.kornet', url: KOREA_URL },
  { labelKey: 'ie.link.geocities', url: GEOCITIES_URL },
  { labelKey: 'ie.link.guestbook', url: GUESTBOOK_URL },
  { labelKey: 'ie.link.downloads', url: DOWNLOADS_URL },
  { labelKey: 'ie.link.local', url: LOCAL_ROOT_URL },
]

export function InternetExplorerApp({
  close,
  openApp,
  openFsNode,
  setTitle,
}: AppWindowProps) {
  const { locale, t } = useI18n()
  const { nodes: fsNodes, createFile } = useFs()

  const [history, setHistory] = useState<string[]>([OFFLINE_URL])
  const [historyIdx, setHistoryIdx] = useState(0)
  const currentUrl = history[historyIdx] ?? OFFLINE_URL

  const [addressInput, setAddressInput] = useState(OFFLINE_URL)
  const [addressMenuOpen, setAddressMenuOpen] = useState(false)
  const [visitedUrls, setVisitedUrls] = useState<Set<string>>(
    () => new Set([OFFLINE_URL.toLowerCase()]),
  )

  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [hoverUrl, setHoverUrl] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const [showToolbar, setShowToolbar] = useState(true)
  const [showAddressBar, setShowAddressBar] = useState(true)
  const [showLinksBar, setShowLinksBar] = useState(false)
  const [showStatusBar, setShowStatusBar] = useState(true)
  const [fontSize, setFontSize] = useState<FontSizeMode>('medium')

  const [favorites, setFavorites] = useState<IeFavorite[]>(loadFavorites)
  const [guestbook, setGuestbook] = useState<GuestbookEntry[]>(loadGuestbook)
  const [hitCount] = useState<number>(() => incrementHitCounter())

  const [showAddFav, setShowAddFav] = useState(false)
  const [showOrgFav, setShowOrgFav] = useState(false)
  const [showHistoryDialog, setShowHistoryDialog] = useState(false)
  const [showSource, setShowSource] = useState(false)
  const [showAbout, setShowAbout] = useState(false)
  const [alertMessage, setAlertMessage] = useState<string | null>(null)

  const addressInputRef = useRef<HTMLInputElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const loadTimerRef = useRef<number[]>([])

  const clearLoadTimers = useCallback(() => {
    for (const id of loadTimerRef.current) {
      window.clearTimeout(id)
    }
    loadTimerRef.current = []
  }, [])

  const stopLoading = useCallback(() => {
    clearLoadTimers()
    setLoading(false)
    setProgress(0)
    setStatusMessage(t('ie.status.stopped'))
  }, [clearLoadTimers, t])

  const triggerLoadAnimation = useCallback(
    (targetUrl: string) => {
      clearLoadTimers()
      setLoading(true)
      setProgress(18)
      setStatusMessage(t('ie.status.connecting', { url: targetUrl }))

      const t1 = window.setTimeout(() => {
        setProgress(48)
        setStatusMessage(t('ie.status.opening', { url: targetUrl }))
      }, 190)

      const t2 = window.setTimeout(() => {
        setProgress(84)
      }, 420)

      const t3 = window.setTimeout(() => {
        setLoading(false)
        setProgress(0)
        setStatusMessage(null)
      }, 640)

      loadTimerRef.current = [t1, t2, t3]
    },
    [clearLoadTimers, t],
  )

  useEffect(() => {
    if (!loading) return
    return beginBusy('appstarting')
  }, [loading])

  useEffect(() => {
    return () => clearLoadTimers()
  }, [clearLoadTimers])

  const page = useMemo(() => getRetroPageMeta(currentUrl, locale), [currentUrl, locale])

  useEffect(() => {
    setTitle(`${page.title} - Microsoft Internet Explorer`)
  }, [page.title, setTitle])

  const navigate = useCallback(
    (rawTarget: string, pushHistory = true) => {
      const normalized = normalizeIeUrl(rawTarget)
      setAddressInput(normalized)
      setAddressMenuOpen(false)
      setHoverUrl(null)
      playSound('click')

      if (pushHistory) {
        setHistory((prev) => {
          const sliced = prev.slice(0, historyIdx + 1)
          if (sliced[sliced.length - 1] === normalized) return sliced
          return [...sliced, normalized]
        })
        setHistoryIdx((prev) => (history[prev] === normalized ? prev : prev + 1))
      }

      setVisitedUrls((prev) => {
        const key = normalized.toLowerCase()
        if (prev.has(key)) return prev
        const next = new Set(prev)
        next.add(key)
        return next
      })

      if (viewportRef.current) {
        viewportRef.current.scrollTop = 0
      }

      triggerLoadAnimation(normalized)
    },
    [history, historyIdx, triggerLoadAnimation],
  )

  const jumpToHistoryIndex = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= history.length) return
      const target = history[idx]
      setHistoryIdx(idx)
      setAddressInput(target)
      setHoverUrl(null)
      playSound('click')
      triggerLoadAnimation(target)
    },
    [history, triggerLoadAnimation],
  )

  const canGoBack = historyIdx > 0
  const canGoForward = historyIdx < history.length - 1

  const handleBack = useCallback(() => {
    if (!canGoBack) return
    jumpToHistoryIndex(historyIdx - 1)
  }, [canGoBack, historyIdx, jumpToHistoryIndex])

  const handleForward = useCallback(() => {
    if (!canGoForward) return
    jumpToHistoryIndex(historyIdx + 1)
  }, [canGoForward, historyIdx, jumpToHistoryIndex])

  const handleRefresh = useCallback(() => {
    playSound('click')
    triggerLoadAnimation(currentUrl)
  }, [currentUrl, triggerLoadAnimation])

  const handleAddressSubmit = (e: FormEvent) => {
    e.preventDefault()
    navigate(addressInput, true)
  }

  const handleCycleFont = useCallback(() => {
    setFontSize((curr) => {
      const nextIdx = (FONT_CYCLE.indexOf(curr) + 1) % FONT_CYCLE.length
      return FONT_CYCLE[nextIdx]
    })
  }, [])

  const handlePrint = useCallback(() => {
    playSound('ding')
    setAlertMessage(t('ie.printNotice'))
  }, [t])

  const handleAddFavorite = useCallback((title: string, url: string) => {
    setFavorites((prev) => {
      const next: IeFavorite[] = [
        ...prev,
        { id: `fav-${Date.now()}`, title, url },
      ]
      saveFavorites(next)
      return next
    })
  }, [])

  const handleRemoveFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = prev.filter((f) => f.id !== id)
      saveFavorites(next)
      return next
    })
  }, [])

  const handleResetFavorites = useCallback(() => {
    const next = [...DEFAULT_FAVORITES]
    setFavorites(next)
    saveFavorites(next)
  }, [])

  const handleAddGuestbook = useCallback((name: string, email: string, message: string) => {
    const entry: GuestbookEntry = {
      id: `gb-${Date.now()}`,
      name,
      email,
      message,
      date: '1997-12-13',
    }
    setGuestbook((prev) => {
      const next = [entry, ...prev]
      saveGuestbook(next)
      return next
    })
    playSound('ding')
  }, [])

  const handleDownloadToFs = useCallback(
    (fileName: string, content: string): string | null => {
      const created = createFile({
        parentId: FS_FOLDER_ID.MY_DOCUMENTS,
        name: fileName,
        kind: 'text',
        content,
      })
      if (created) {
        playSound('chimes')
        return created.id
      }
      return null
    },
    [createFile],
  )

  const handleSaveCurrentSourceToFs = useCallback(
    (openInNotepad: boolean) => {
      const safeName = `${page.title.replace(/[^a-zA-Z0-9가-힣_-]+/g, '_').slice(0, 24) || 'page'}.txt`
      const nodeId = handleDownloadToFs(safeName, page.sourceHtml)
      if (!nodeId) return
      if (openInNotepad) {
        openApp('notepad', { fileId: nodeId })
      } else {
        setAlertMessage(t('ie.savedToFs', { name: safeName }))
      }
    },
    [handleDownloadToFs, openApp, page.sourceHtml, page.title, t],
  )

  // Keyboard shortcuts: Alt+Left, Alt+Right, F5, Esc, Alt+D / Ctrl+L
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showAddFav || showOrgFav || showHistoryDialog || showSource || showAbout || alertMessage) {
        return
      }
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault()
        handleBack()
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault()
        handleForward()
      } else if (e.key === 'F5') {
        e.preventDefault()
        handleRefresh()
      } else if (e.key === 'Escape' && loading) {
        e.preventDefault()
        stopLoading()
      } else if (
        (e.altKey && e.key.toLowerCase() === 'd') ||
        (e.ctrlKey && e.key.toLowerCase() === 'l')
      ) {
        e.preventDefault()
        addressInputRef.current?.focus()
        addressInputRef.current?.select()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    alertMessage,
    handleBack,
    handleForward,
    handleRefresh,
    loading,
    showAbout,
    showAddFav,
    showHistoryDialog,
    showOrgFav,
    showSource,
    stopLoading,
  ])

  const dropdownUrls = useMemo(() => {
    const unique = new Set<string>([
      HOME_URL,
      SEARCH_URL,
      KOREA_URL,
      GEOCITIES_URL,
      GUESTBOOK_URL,
      DOWNLOADS_URL,
      NEWS_URL,
      LOCAL_ROOT_URL,
      ...history,
    ])
    return Array.from(unique)
  }, [history])

  const menus: readonly MenubarMenu[] = useMemo(
    () => [
      {
        id: 'file',
        label: t('menu.file'),
        items: [
          {
            id: 'open-url',
            label: t('ie.menu.open'),
            shortcut: 'Ctrl+L',
            onSelect: () => {
              setShowAddressBar(true)
              window.setTimeout(() => {
                addressInputRef.current?.focus()
                addressInputRef.current?.select()
              }, 0)
            },
          },
          {
            id: 'save-fs',
            label: t('ie.menu.saveAs'),
            onSelect: () => handleSaveCurrentSourceToFs(false),
          },
          { type: 'divider' },
          {
            id: 'print',
            label: t('ie.toolbar.print'),
            onSelect: handlePrint,
          },
          { type: 'divider' },
          {
            id: 'close',
            label: t('menu.exit'),
            onSelect: close,
          },
        ],
      },
      {
        id: 'edit',
        label: t('menu.edit'),
        items: [
          {
            id: 'copy-url',
            label: t('ie.menu.copyUrl'),
            onSelect: () => {
              void navigator.clipboard?.writeText(currentUrl).catch(() => {})
            },
          },
          {
            id: 'select-address',
            label: t('ie.menu.selectAddress'),
            shortcut: 'Alt+D',
            onSelect: () => {
              addressInputRef.current?.focus()
              addressInputRef.current?.select()
            },
          },
        ],
      },
      {
        id: 'view',
        label: t('menu.view'),
        items: [
          {
            id: 'toggle-toolbar',
            label: t('ie.menu.toolbar'),
            checked: showToolbar,
            onSelect: () => setShowToolbar((v) => !v),
          },
          {
            id: 'toggle-address',
            label: t('ie.menu.addressBar'),
            checked: showAddressBar,
            onSelect: () => setShowAddressBar((v) => !v),
          },
          {
            id: 'toggle-links',
            label: t('ie.menu.linksBar'),
            checked: showLinksBar,
            onSelect: () => setShowLinksBar((v) => !v),
          },
          {
            id: 'toggle-status',
            label: t('ie.menu.statusBar'),
            checked: showStatusBar,
            onSelect: () => setShowStatusBar((v) => !v),
          },
          { type: 'divider' },
          {
            id: 'stop',
            label: t('ie.toolbar.stop'),
            shortcut: 'Esc',
            disabled: !loading,
            onSelect: stopLoading,
          },
          {
            id: 'refresh',
            label: t('ie.toolbar.refresh'),
            shortcut: 'F5',
            onSelect: handleRefresh,
          },
          { type: 'divider' },
          {
            id: 'source',
            label: t('ie.menu.source'),
            onSelect: () => setShowSource(true),
          },
        ],
      },
      {
        id: 'go',
        label: t('ie.menu.go'),
        items: [
          {
            id: 'back',
            label: t('ie.toolbar.back'),
            shortcut: 'Alt+←',
            disabled: !canGoBack,
            onSelect: handleBack,
          },
          {
            id: 'forward',
            label: t('ie.toolbar.forward'),
            shortcut: 'Alt+→',
            disabled: !canGoForward,
            onSelect: handleForward,
          },
          { type: 'divider' },
          {
            id: 'start-page',
            label: t('ie.menu.startPage'),
            onSelect: () => navigate(HOME_URL),
          },
          {
            id: 'search-web',
            label: t('ie.menu.searchWeb'),
            onSelect: () => navigate(SEARCH_URL),
          },
          {
            id: 'open-history',
            label: t('ie.toolbar.history'),
            onSelect: () => setShowHistoryDialog(true),
          },
        ],
      },
      {
        id: 'favorites',
        label: t('ie.menu.favorites'),
        items: [
          {
            id: 'add-fav',
            label: t('ie.menu.addFav'),
            onSelect: () => setShowAddFav(true),
          },
          {
            id: 'org-fav',
            label: t('ie.menu.orgFav'),
            onSelect: () => setShowOrgFav(true),
          },
          { type: 'divider' },
          ...favorites.map((fav) => ({
            id: fav.id,
            label: fav.title,
            onSelect: () => navigate(fav.url),
          })),
        ],
      },
      {
        id: 'help',
        label: t('menu.help'),
        items: [
          {
            id: 'help-topics',
            label: t('menu.helpTopics'),
            onSelect: () => openApp('help'),
          },
          { type: 'divider' },
          {
            id: 'about',
            label: t('ie.menu.about'),
            onSelect: () => setShowAbout(true),
          },
        ],
      },
    ],
    [
      canGoBack,
      canGoForward,
      close,
      currentUrl,
      favorites,
      handleBack,
      handleForward,
      handlePrint,
      handleRefresh,
      handleSaveCurrentSourceToFs,
      loading,
      navigate,
      openApp,
      showAddressBar,
      showLinksBar,
      showStatusBar,
      showToolbar,
      stopLoading,
      t,
    ],
  )

  const pageCtx: RetroPageContext = useMemo(
    () => ({
      url: currentUrl,
      locale,
      visitedUrls,
      hitCount,
      guestbook,
      fsNodes,
      navigate: (target) => navigate(target, true),
      setHoverUrl,
      openApp,
      openFsNode,
      onAddGuestbook: handleAddGuestbook,
      onDownloadToFs: handleDownloadToFs,
    }),
    [
      currentUrl,
      fsNodes,
      guestbook,
      handleAddGuestbook,
      handleDownloadToFs,
      hitCount,
      locale,
      navigate,
      openApp,
      openFsNode,
      visitedUrls,
    ],
  )

  const statusText = hoverUrl
    ? t('ie.status.shortcut', { url: hoverUrl })
    : statusMessage ?? t('ie.status.done')

  const progressBlocks = Math.round((progress / 100) * 10)
  const isLocalFile = currentUrl.toLowerCase().startsWith('file:///')
  const backMenuItems = useMemo<RebarMenuItem[]>(
    () =>
      history
        .slice(0, historyIdx)
        .map((url, idx) => ({
          key: `back-${idx}-${url}`,
          label: url,
          onSelect: () => jumpToHistoryIndex(idx),
        }))
        .reverse(),
    [history, historyIdx, jumpToHistoryIndex],
  )
  const forwardMenuItems = useMemo<RebarMenuItem[]>(
    () =>
      history.slice(historyIdx + 1).map((url, offset) => {
        const idx = historyIdx + 1 + offset
        return {
          key: `fwd-${idx}-${url}`,
          label: url,
          onSelect: () => jumpToHistoryIndex(idx),
        }
      }),
    [history, historyIdx, jumpToHistoryIndex],
  )

  return (
    <div
      className="w95-shell-app w95-ie-app"
      onClick={() => {
        if (addressMenuOpen) setAddressMenuOpen(false)
      }}
    >
      <Win95Rebar>
        {/* Row 1: Shared IE 4.01 Menu Bar + Right-Docked Pure Black Throbber */}
        <Win95RebarMenubarRow menus={menus} loading={loading} />

      {/* Row 2: Shared IE 4.01 Grayscale-to-Color Standard Toolbar */}
      {showToolbar && (
        <Win95RebarToolbarRow>
          <Win95RebarSplitButton
            icon={<ToolbarIcon name="back" disabled={!canGoBack} />}
            label={t('ie.toolbar.back')}
            arrowLabel="Back history"
            disabled={!canGoBack}
            menuItems={backMenuItems}
            menuMinWidth={240}
            menuMaxWidth={340}
            onClick={handleBack}
          />
          <Win95RebarSplitButton
            icon={<ToolbarIcon name="forward" disabled={!canGoForward} />}
            label={t('ie.toolbar.forward')}
            arrowLabel="Forward history"
            disabled={!canGoForward}
            menuItems={forwardMenuItems}
            menuMinWidth={240}
            menuMaxWidth={340}
            onClick={handleForward}
          />
          <Win95RebarToolButton
            icon={<ToolbarIcon name="stop" disabled={!loading} />}
            label={t('ie.toolbar.stop')}
            disabled={!loading}
            onClick={stopLoading}
          />
          <Win95RebarToolButton
            icon={<ToolbarIcon name="refresh" />}
            label={t('ie.toolbar.refresh')}
            onClick={handleRefresh}
          />
          <Win95RebarToolButton
            icon={<ToolbarIcon name="home" />}
            label={t('ie.toolbar.home')}
            onClick={() => navigate(HOME_URL)}
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<ToolbarIcon name="search" />}
            label={t('ie.toolbar.search')}
            onClick={() => navigate(SEARCH_URL)}
          />
          <Win95RebarToolButton
            icon={<ToolbarIcon name="favorites" />}
            label={t('ie.toolbar.favorites')}
            onClick={() => setShowOrgFav(true)}
          />
          <Win95RebarToolButton
            icon={<ToolbarIcon name="history" />}
            label={t('ie.toolbar.history')}
            onClick={() => setShowHistoryDialog(true)}
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<ToolbarIcon name="font" />}
            label={t('ie.toolbar.font')}
            onClick={handleCycleFont}
          />
          <Win95RebarToolButton
            icon={<ToolbarIcon name="print" />}
            label={t('ie.toolbar.print')}
            onClick={handlePrint}
          />
        </Win95RebarToolbarRow>
      )}

      {/* Row 3: Shared IE 4.01 Combined Address + Links Rebar Row */}
      {showAddressBar && (
        <form className="w95-rebar__row w95-rebar__address-row" onSubmit={handleAddressSubmit}>
          <span className="w95-rebar__gripper" aria-hidden="true" />
          <span className="w95-rebar__address-label">{t('ie.address')}</span>
          <div className="w95-rebar__combo w95-bevel-in">
            <img
              src="/icons/ie-page.png"
              alt=""
              width={16}
              height={16}
              className="w95-rebar__combo-icon"
            />
            <input
              ref={addressInputRef}
              type="text"
              className="w95-rebar__combo-input"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              onFocus={(e) => e.currentTarget.select()}
              spellCheck={false}
              aria-label={t('ie.address')}
            />
            <button
              type="button"
              className="w95-rebar__combo-drop"
              aria-label="Address history"
              onClick={(e) => {
                e.stopPropagation()
                setAddressMenuOpen((open) => !open)
              }}
            >
              <Win95DropdownArrow />
            </button>

            {addressMenuOpen && (
              <div className="w95-rebar__combo-menu" role="listbox">
                {dropdownUrls.map((u) => (
                  <button
                    key={u}
                    type="button"
                    className={`w95-rebar__combo-option${u === currentUrl ? ' w95-rebar__combo-option--active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(u)
                    }}
                  >
                    <img src="/icons/ie-page.png" alt="" width={16} height={16} />
                    <span>{u}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <span className="w95-rebar__band-divider" aria-hidden="true" />
          <span className="w95-rebar__gripper" aria-hidden="true" />
          <button
            type="button"
            className={`w95-ie-links-toggle${showLinksBar ? ' is-open' : ''}`}
            onClick={() => setShowLinksBar((v) => !v)}
            title={t('ie.links')}
          >
            {t('ie.links')}
          </button>
        </form>
      )}

      {/* Collapsible Quick Links Row (toggled by clicking "Links" / "연결") */}
      {showLinksBar && (
        <div className="w95-rebar__row w95-ie-linksbar">
          <span className="w95-rebar__gripper" aria-hidden="true" />
          <span className="w95-rebar__address-label">{t('ie.links')}</span>
          <div className="w95-ie-links-list">
            {QUICK_LINKS.map((item) => (
              <button
                key={item.url}
                type="button"
                className={`w95-ie-quicklink${currentUrl.toLowerCase() === item.url.toLowerCase() ? ' is-active' : ''}`}
                onClick={() => navigate(item.url)}
                onMouseEnter={() => setHoverUrl(item.url)}
                onMouseLeave={() => setHoverUrl(null)}
              >
                <img src="/icons/ie-page.png" alt="" width={14} height={14} />
                <span>{t(item.labelKey as Parameters<typeof t>[0])}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      </Win95Rebar>

      {/* Document Viewport */}
      <div className="w95-ie-viewport-frame w95-bevel-in">
        <div
          ref={viewportRef}
          className={`w95-ie-viewport w95-ie-font--${fontSize}`}
        >
          <RetroPageView ctx={pageCtx} />
        </div>
      </div>

      {/* Authentic IE 4.0 Status Bar */}
      {showStatusBar && (
        <div className="w95-statusbar w95-ie-statusbar">
          <div className="w95-statusbar__pane w95-tray w95-ie-status-main">
            <img src="/icons/ie-page.png" alt="" width={14} height={14} />
            <span>{statusText}</span>
          </div>
          <div className="w95-statusbar__pane w95-tray w95-ie-status-prog" aria-hidden="true">
            {loading && (
              <div className="w95-ie-prog-track">
                {Array.from({ length: progressBlocks }, (_, i) => (
                  <span key={i} className="w95-ie-prog-block" />
                ))}
              </div>
            )}
          </div>
          <div className="w95-statusbar__pane w95-tray w95-ie-status-slot" aria-hidden="true" />
          <div className="w95-statusbar__pane w95-tray w95-ie-status-zone">
            <img
              src={isLocalFile ? '/icons/computer-small.png' : '/icons/ie-small.png'}
              alt=""
              width={14}
              height={14}
            />
            <span>{isLocalFile ? t('ie.zone.local') : t('ie.zone.internet')}</span>
          </div>
        </div>
      )}

      {showAddFav && (
        <AddFavoriteDialog
          defaultTitle={page.title}
          url={currentUrl}
          onAdd={handleAddFavorite}
          onClose={() => setShowAddFav(false)}
        />
      )}

      {showOrgFav && (
        <OrganizeFavoritesDialog
          favorites={favorites}
          onOpenUrl={(u) => navigate(u)}
          onRemove={handleRemoveFavorite}
          onReset={handleResetFavorites}
          onClose={() => setShowOrgFav(false)}
        />
      )}

      {showHistoryDialog && (
        <HistoryDialog
          history={history}
          currentIndex={historyIdx}
          onJump={jumpToHistoryIndex}
          onClose={() => setShowHistoryDialog(false)}
        />
      )}

      {showSource && (
        <ViewSourceDialog
          url={currentUrl}
          sourceHtml={page.sourceHtml}
          onSaveToNotepad={() => {
            setShowSource(false)
            handleSaveCurrentSourceToFs(true)
          }}
          onClose={() => setShowSource(false)}
        />
      )}

      {showAbout && <AboutIeDialog onClose={() => setShowAbout(false)} />}

      {alertMessage && (
        <Win95Alert
          type="info"
          title={t('app.ie.title')}
          message={alertMessage}
          onClose={() => setAlertMessage(null)}
        />
      )}
    </div>
  )
}
