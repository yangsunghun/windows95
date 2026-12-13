import { useState, type FormEvent, type ReactNode } from 'react'
import { FS_FOLDER_ID } from '../../fs'
import type { FsNode } from '../../fs/types'
import type { OpenAppFn } from '../types'
import {
  DOWNLOADS_URL,
  GEOCITIES_URL,
  GUESTBOOK_URL,
  HOME_URL,
  KOREA_URL,
  LOCAL_ROOT_URL,
  NEWS_URL,
  OFFLINE_URL,
  SEARCH_URL,
  type GuestbookEntry,
} from './ie-storage'

export type RetroPageContext = {
  url: string
  locale: 'en' | 'ko'
  visitedUrls: ReadonlySet<string>
  hitCount: number
  guestbook: readonly GuestbookEntry[]
  fsNodes: Record<string, FsNode>
  navigate: (url: string) => void
  setHoverUrl: (url: string | null) => void
  openApp: OpenAppFn
  openFsNode: (nodeId: string) => void
  onAddGuestbook: (name: string, email: string, message: string) => void
  onDownloadToFs: (fileName: string, content: string) => string | null
}

function RetroLink({
  href,
  ctx,
  children,
  className,
}: {
  href: string
  ctx: RetroPageContext
  children: ReactNode
  className?: string
}) {
  const visited = ctx.visitedUrls.has(href.toLowerCase())
  return (
    <a
      href={href}
      className={`w95-ie-link${visited ? ' is-visited' : ''}${className ? ` ${className}` : ''}`}
      onClick={(e) => {
        e.preventDefault()
        ctx.navigate(href)
      }}
      onMouseEnter={() => ctx.setHoverUrl(href)}
      onMouseLeave={() => ctx.setHoverUrl(null)}
    >
      {children}
    </a>
  )
}

type SearchablePage = {
  url: string
  titleEn: string
  titleKo: string
  descEn: string
  descKo: string
  keywords: string
}

const SEARCH_INDEX: readonly SearchablePage[] = [
  {
    url: HOME_URL,
    titleEn: 'Microsoft Windows 95 Start Page',
    titleKo: 'Microsoft Windows 95 시작 페이지',
    descEn: 'Official Windows 95 welcome portal, quick links, and daily tips.',
    descKo: 'Windows 95 공식 환영 포털, 추천 링크 및 오늘의 팁.',
    keywords: 'microsoft windows 95 start welcome msn home 시작 윈도우95 마이크로소프트',
  },
  {
    url: SEARCH_URL,
    titleEn: 'Yahoo! - 1997 Web Directory & Search',
    titleKo: 'Yahoo! - 1997 웹 디렉토리 및 검색',
    descEn: 'Browse the World Wide Web by category or search curated 1997 sites.',
    descKo: '카테고리별 웹 디렉토리 및 1997년 웹사이트 검색 엔진.',
    keywords: 'yahoo search directory web portal 야후 검색 디렉토리',
  },
  {
    url: KOREA_URL,
    titleEn: 'KORNET 97 - Korea Internet Guide',
    titleKo: '코넷(KORNET) 97 - 대한민국 인터넷 안내',
    descEn: 'Korean internet portal, PC communications (Hitel, Chollian, Nownuri), and web guide.',
    descKo: '1997년 대한민국 인터넷 안내, 하이텔·천리안·나우누리 소식 및 인기 홈페이지.',
    keywords: 'korea kornet hitel chollian nownuri 한국 코넷 하이텔 천리안 나우누리 pc통신',
  },
  {
    url: GEOCITIES_URL,
    titleEn: "GeoCities SiliconValley 9595 - Cyber Home '97",
    titleKo: "지오시티즈(GeoCities) 9595 - 사이버 홈 '97",
    descEn: 'Classic 90s personal homepage with starry background, Win95 games, and WebRing.',
    descKo: '별빛 배경, 90년대 감성 개인 홈페이지, Win95 게임 바로가기 및 웹링.',
    keywords: 'geocities personal homepage cyber midi games minesweeper solitaire 지오시티즈 홈페이지 게임 지뢰찾기 카드놀이',
  },
  {
    url: GUESTBOOK_URL,
    titleEn: 'Retro Guestbook - Sign My Guestbook!',
    titleKo: '추억의 방명록 - 발자국을 남겨주세요!',
    descEn: 'Leave a message in the 1997 guestbook (saved to localStorage).',
    descKo: '1997년 감성 방명록에 글을 남기고 다른 방문객의 인사를 확인하세요.',
    keywords: 'guestbook sign message visitors 방명록 글쓰기 인사',
  },
  {
    url: DOWNLOADS_URL,
    titleEn: 'DOWNLOAD.COM - Windows 95 Shareware Archive',
    titleKo: '자료실 - Windows 95 셰어웨어 & 텍스트 모음',
    descEn: 'Download classic guides, HTML tutorials, and game tips directly to C:\\My Documents.',
    descKo: 'Win95 팁, HTML 입문서, 게임 비기 파일을 내 컴퓨터(C:\\My Documents)로 직접 다운로드.',
    keywords: 'download shareware files tips html tutorial cheat 자료실 다운로드 파일 셰어웨어',
  },
  {
    url: NEWS_URL,
    titleEn: 'CNN Interactive - 1997 Technology & World Headlines',
    titleKo: 'CNN 1997 - 테크놀로지 & 세계 주요 뉴스',
    descEn: 'Breaking news from 1997: IE 4.0 release, Pentium MMX, Deep Blue, and 56K modems.',
    descKo: '1997년 주요 IT 뉴스: IE 4.0 출시, 펜티엄 MMX, 딥블루 승리, 56K 모뎀 소식.',
    keywords: 'cnn news 1997 tech pentium mmx modem deep blue 뉴스 기술 펜티엄 모뎀',
  },
  {
    url: LOCAL_ROOT_URL,
    titleEn: 'Local Disk (C:\\) - Virtual File System Index',
    titleKo: '로컬 디스크 (C:\\) - 가상 파일 시스템 탐색',
    descEn: 'Browse local files stored on your Windows 95 C:\\ drive inside Internet Explorer.',
    descKo: '인터넷 익스플로러 안에서 내 컴퓨터 C:\\ 드라이브 파일을 바로 열람합니다.',
    keywords: 'local file c drive documents explorer 로컬 파일 드라이브 탐색',
  },
]

type DownloadItem = {
  fileName: string
  sizeLabel: string
  titleEn: string
  titleKo: string
  descEn: string
  descKo: string
  contentEn: string
  contentKo: string
}

const SHAREWARE_FILES: readonly DownloadItem[] = [
  {
    fileName: 'WIN95_TIPS.TXT',
    sizeLabel: '1.2 KB',
    titleEn: 'Windows 95 Power User Shortcuts',
    titleKo: 'Windows 95 파워유저 단축키 모음',
    descEn: 'Essential keyboard tricks for the brand-new Start Menu and Taskbar.',
    descKo: '시작 메뉴, 창 전환, 작업 표시줄을 200% 활용하는 핵심 단축키 정리.',
    contentEn: `==================================================
  WINDOWS 95 POWER USER TIPS (1997 Edition)
==================================================
* Ctrl+Esc      : Open the Start Menu anywhere
* Alt+Tab       : Switch between open windows
* Alt+F4        : Close the active window
* F2            : Rename selected file or new Solitaire deal
* Right-Click   : Context menus work everywhere in Win95!

Downloaded via Microsoft Internet Explorer 4.0
`,
    contentKo: `==================================================
  Windows 95 파워유저 핵심 팁 (1997년판)
==================================================
* Ctrl+Esc      : 언제 어디서나 시작 메뉴 열기
* Alt+Tab       : 열려 있는 창 빠르게 전환하기
* Alt+F4        : 현재 활성 창 닫기
* F2            : 파일 이름 바꾸기 / 카드놀이 새 게임
* 바탕화면 우클릭: 디스플레이 등록 정보 및 새 폴더 만들기

Microsoft Internet Explorer 4.0 자료실에서 다운로드됨
`,
  },
  {
    fileName: 'HTML32_GUIDE.TXT',
    sizeLabel: '1.4 KB',
    titleEn: 'HTML 3.2 Homepage Starter Guide',
    titleKo: '나만의 HTML 3.2 홈페이지 만들기 입문',
    descEn: 'Learn <TABLE>, <BLINK>, <MARQUEE>, and <HR> tags to build your GeoCities page!',
    descKo: '<TABLE>, <MARQUEE>, <HR> 태그로 1997년 감성 홈페이지를 만드는 기초 가이드.',
    contentEn: `<html>
<head><title>My First 1997 Homepage</title></head>
<body bgcolor="#C0C0C0" text="#000000" link="#0000FF" vlink="#800080">
  <center>
    <h1>Welcome to My Cyber Home!</h1>
    <marquee>Best viewed with Internet Explorer 4.0 at 800x600!</marquee>
    <hr>
    <p>Sign my <a href="guestbook.htm">Guestbook</a>!</p>
  </center>
</body>
</html>
`,
    contentKo: `<html>
<head><title>나의 첫 1997 홈페이지</title></head>
<body bgcolor="#C0C0C0" text="#000000" link="#0000FF" vlink="#800080">
  <center>
    <h1>사이버 홈에 오신 것을 환영합니다!</h1>
    <marquee>본 홈페이지는 IE 4.0 (800x600)에 최적화되어 있습니다.</marquee>
    <hr>
    <p>가시기 전에 <a href="guestbook.htm">방명록</a>에 인사 남겨주세요!</p>
  </center>
</body>
</html>
`,
  },
  {
    fileName: 'GAME_SECRETS.TXT',
    sizeLabel: '1.1 KB',
    titleEn: 'Solitaire & Minesweeper Pro Guide',
    titleKo: '카드놀이 & 지뢰찾기 고수 공략집',
    descEn: 'Vegas scoring rules, quick right-click tricks, and Minesweeper chord technique.',
    descKo: '카드놀이 베가스 룰·우클릭 자동 올리기와 지뢰찾기 3x3 동시 열기 공략.',
    contentEn: `=== WINDOWS 95 CLASSIC GAMES PRO GUIDE ===

[SOLITAIRE]
- Double-click any card or right-click the green felt to send cards to foundation.
- Vegas Mode starts at -$52 and awards +$5 per foundation card!
- Time bonus on Standard Timed Game: floor(700,000 / seconds).

[MINESWEEPER]
- Hold left-click on an opened number with matching flags to chord-reveal 3x3!
- Try Custom Board up to 30x24 for the ultimate challenge.
`,
    contentKo: `=== Windows 95 기본 게임 고수 공략집 ===

[카드놀이 (Solitaire)]
- 카드를 더블클릭하거나 초록 바탕을 우클릭하면 홈으로 바로 올라갑니다.
- 베가스 모드는 -$52에서 시작해 홈에 1장 올릴 때마다 +$5를 얻습니다!
- 표준 시간 제한 게임에서 승리하면 700,000 / 경과초 보너스 점수를 받습니다.

[지뢰찾기 (Minesweeper)]
- 깃발 수가 일치하는 숫자 칸을 누르고 있으면 주변 3x3 칸을 한 번에 열 수 있습니다.
- 게임 -> 사용자 지정에서 최대 30x24 보드에 도전해 보세요!
`,
  },
]

const FUTURE_SITES = [
  'google.',
  'youtube.',
  'naver.',
  'facebook.',
  'instagram.',
  'twitter.',
  'x.com',
  'github.',
  'chatgpt.',
  'openai.',
  'netflix.',
  'tiktok.',
]

function QuickSearchForm({
  ctx,
  initialQuery = '',
  buttonLabel,
}: {
  ctx: RetroPageContext
  initialQuery?: string
  buttonLabel: string
}) {
  const [q, setQ] = useState(initialQuery)
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = q.trim()
    if (!trimmed) {
      ctx.navigate(SEARCH_URL)
    } else {
      ctx.navigate(`${SEARCH_URL}?q=${encodeURIComponent(trimmed)}`)
    }
  }

  return (
    <form className="w95-ie-inline-form" onSubmit={onSubmit}>
      <input
        type="text"
        className="w95-ie-html-input"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={ctx.locale === 'ko' ? '검색어를 입력하세요...' : 'Enter keywords...'}
      />
      <button type="submit" className="w95-ie-html-btn">
        {buttonLabel}
      </button>
    </form>
  )
}

function GuestbookView({ ctx }: { ctx: RetroPageContext }) {
  const isKo = ctx.locale === 'ko'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [signedNotice, setSignedNotice] = useState(false)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !message.trim()) return
    ctx.onAddGuestbook(name.trim(), email.trim(), message.trim())
    setName('')
    setEmail('')
    setMessage('')
    setSignedNotice(true)
  }

  return (
    <div className="w95-ie-page w95-ie-page--classic">
      <div className="w95-ie-center">
        <h1 className="w95-ie-h1-serif">
          {isKo ? '★ 사이버 홈 방명록 (1997) ★' : '★ Sign My 1997 Guestbook! ★'}
        </h1>
        <p className="w95-ie-small">
          <RetroLink href={GEOCITIES_URL} ctx={ctx}>
            {isKo ? '← 사이버 홈으로 돌아가기' : '← Back to GeoCities Home'}
          </RetroLink>
          {' | '}
          <RetroLink href={HOME_URL} ctx={ctx}>
            {isKo ? '시작 페이지' : 'Start Page'}
          </RetroLink>
        </p>
      </div>
      <hr className="w95-ie-hr" />

      <form className="w95-ie-gb-form" onSubmit={handleSubmit}>
        <table className="w95-ie-table w95-ie-table--form">
          <tbody>
            <tr>
              <th>{isKo ? '이름 / 대화명:' : 'Your Name:'}</th>
              <td>
                <input
                  type="text"
                  className="w95-ie-html-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={40}
                  required
                />
              </td>
            </tr>
            <tr>
              <th>{isKo ? '전자우편 (선택):' : 'E-Mail (optional):'}</th>
              <td>
                <input
                  type="text"
                  className="w95-ie-html-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@hitel.net"
                  maxLength={60}
                />
              </td>
            </tr>
            <tr>
              <th>{isKo ? '남길 말씀:' : 'Comments:'}</th>
              <td>
                <textarea
                  className="w95-ie-html-textarea"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={300}
                  required
                />
              </td>
            </tr>
            <tr>
              <td />
              <td>
                <button type="submit" className="w95-ie-html-btn">
                  {isKo ? '방명록 남기기' : 'Sign Guestbook'}
                </button>
                {signedNotice && (
                  <span className="w95-ie-notice">
                    {isKo ? ' 등록되었습니다!' : ' Entry added!'}
                  </span>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </form>

      <hr className="w95-ie-hr" />
      <h2 className="w95-ie-h2">
        {isKo
          ? `방문자 기록 (총 ${ctx.guestbook.length}건)`
          : `Recent Visitors (${ctx.guestbook.length} entries)`}
      </h2>

      {ctx.guestbook.map((entry) => (
        <div key={entry.id} className="w95-ie-gb-entry">
          <div className="w95-ie-gb-entry__head">
            <strong>{entry.name}</strong>
            {entry.email ? <span className="w95-ie-muted"> &lt;{entry.email}&gt;</span> : null}
            <span className="w95-ie-gb-entry__date">{entry.date}</span>
          </div>
          <p className="w95-ie-gb-entry__msg">{entry.message}</p>
        </div>
      ))}
    </div>
  )
}

function DownloadsView({ ctx }: { ctx: RetroPageContext }) {
  const isKo = ctx.locale === 'ko'
  const [downloaded, setDownloaded] = useState<Record<string, string>>({})

  const handleDownload = (item: DownloadItem) => {
    const nodeId = ctx.onDownloadToFs(item.fileName, isKo ? item.contentKo : item.contentEn)
    if (nodeId) {
      setDownloaded((prev) => ({ ...prev, [item.fileName]: nodeId }))
    }
  }

  return (
    <div className="w95-ie-page w95-ie-page--white">
      <div className="w95-ie-dl-banner">
        <span className="w95-ie-dl-logo">DOWNLOAD.COM</span>
        <span>{isKo ? 'Windows 95 셰어웨어 자료실' : 'Windows 95 Shareware Archive'}</span>
      </div>
      <p>
        {isKo
          ? '아래 파일을 클릭하면 가상 하드디스크(C:\\My Documents)에 즉시 저장되며 메모장으로 열어볼 수 있습니다.'
          : 'Click Download below to save classic 1997 text guides straight to C:\\My Documents in your Virtual File System.'}
      </p>

      <table className="w95-ie-table w95-ie-table--bordered">
        <thead>
          <tr>
            <th>{isKo ? '파일 이름' : 'File'}</th>
            <th>{isKo ? '설명' : 'Description'}</th>
            <th>{isKo ? '크기' : 'Size'}</th>
            <th>{isKo ? '동작' : 'Action'}</th>
          </tr>
        </thead>
        <tbody>
          {SHAREWARE_FILES.map((item) => {
            const savedNodeId = downloaded[item.fileName]
            return (
              <tr key={item.fileName}>
                <td>
                  <code>{item.fileName}</code>
                </td>
                <td>
                  <strong>{isKo ? item.titleKo : item.titleEn}</strong>
                  <div className="w95-ie-small">{isKo ? item.descKo : item.descEn}</div>
                </td>
                <td>{item.sizeLabel}</td>
                <td>
                  <button
                    type="button"
                    className="w95-ie-html-btn"
                    onClick={() => handleDownload(item)}
                  >
                    {isKo ? '다운로드' : 'Download'}
                  </button>
                  {savedNodeId && (
                    <div className="w95-ie-dl-done">
                      <span>{isKo ? '저장됨!' : 'Saved!'} </span>
                      <button
                        type="button"
                        className="w95-ie-link-btn"
                        onClick={() => ctx.openFsNode(savedNodeId)}
                      >
                        {isKo ? '[열기]' : '[Open]'}
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <hr className="w95-ie-hr" />
      <p className="w95-ie-small">
        <RetroLink href={LOCAL_ROOT_URL} ctx={ctx}>
          {isKo ? 'C:\\ 드라이브 파일 브라우저로 이동' : 'Browse C:\\ Drive in Internet Explorer'}
        </RetroLink>
        {' | '}
        <RetroLink href={HOME_URL} ctx={ctx}>
          {isKo ? '시작 페이지로' : 'Return to Start Page'}
        </RetroLink>
      </p>
    </div>
  )
}

function resolveLocalFsNode(url: string, nodes: Record<string, FsNode>): FsNode | null {
  const cleaned = decodeURIComponent(url.replace(/^file:\/\/\//i, '').replace(/\\/g, '/'))
  const parts = cleaned.split('/').filter(Boolean)
  if (parts.length === 0) return nodes[FS_FOLDER_ID.C_DRIVE] ?? null
  const startIdx = parts[0].toLowerCase() === 'c:' ? 1 : 0
  let curr: FsNode | undefined = nodes[FS_FOLDER_ID.C_DRIVE]
  for (let i = startIdx; i < parts.length; i++) {
    if (!curr) return null
    const seg = parts[i].toLowerCase()
    const next = Object.values(nodes).find(
      (n) => n.parentId === curr!.id && n.name.toLowerCase() === seg,
    )
    if (!next) return null
    curr = next
  }
  return curr ?? null
}

function buildLocalFsUrl(node: FsNode, nodes: Record<string, FsNode>): string {
  const segs: string[] = []
  let curr: FsNode | undefined = node
  while (curr && curr.id !== FS_FOLDER_ID.C_DRIVE) {
    segs.unshift(curr.name)
    curr = curr.parentId ? nodes[curr.parentId] : undefined
  }
  return segs.length === 0 ? LOCAL_ROOT_URL : `file:///C:/${segs.join('/')}`
}

function LocalFsView({ ctx }: { ctx: RetroPageContext }) {
  const isKo = ctx.locale === 'ko'
  const node = resolveLocalFsNode(ctx.url, ctx.fsNodes)

  if (!node) {
    return (
      <div className="w95-ie-page w95-ie-page--white">
        <h1 className="w95-ie-h1">{isKo ? '파일을 찾을 수 없습니다' : 'File Not Found'}</h1>
        <p>
          <code>{ctx.url}</code>
        </p>
        <p>
          <RetroLink href={LOCAL_ROOT_URL} ctx={ctx}>
            file:///C:/
          </RetroLink>
        </p>
      </div>
    )
  }

  if (node.kind === 'folder') {
    const children = Object.values(ctx.fsNodes)
      .filter((n) => n.parentId === node.id)
      .sort((a, b) => {
        if (a.kind === 'folder' && b.kind !== 'folder') return -1
        if (a.kind !== 'folder' && b.kind === 'folder') return 1
        return a.name.localeCompare(b.name)
      })
    const parentNode = node.parentId ? ctx.fsNodes[node.parentId] : null

    return (
      <div className="w95-ie-page w95-ie-page--white">
        <h1 className="w95-ie-h1-serif">
          {isKo ? `인덱스: ${ctx.url}` : `Index of ${ctx.url}`}
        </h1>
        <hr className="w95-ie-hr" />
        <ul className="w95-ie-fs-list">
          {parentNode && (
            <li>
              <RetroLink href={buildLocalFsUrl(parentNode, ctx.fsNodes)} ctx={ctx}>
                [..] {isKo ? '상위 디렉터리' : 'Parent Directory'}
              </RetroLink>
            </li>
          )}
          {children.map((child) => (
            <li key={child.id}>
              <RetroLink href={buildLocalFsUrl(child, ctx.fsNodes)} ctx={ctx}>
                {child.kind === 'folder' ? `[DIR] ${child.name}/` : child.name}
              </RetroLink>{' '}
              <span className="w95-ie-muted">
                {child.kind === 'folder' ? '' : `(${child.size} bytes)`}
              </span>
            </li>
          ))}
          {children.length === 0 && (
            <li className="w95-ie-muted">
              {isKo ? '(비어 있는 폴더입니다)' : '(Folder is empty)'}
            </li>
          )}
        </ul>
      </div>
    )
  }

  return (
    <div className="w95-ie-page w95-ie-page--white">
      <div className="w95-ie-fs-filebar">
        <strong>{node.name}</strong>
        <button
          type="button"
          className="w95-ie-html-btn"
          onClick={() => ctx.openFsNode(node.id)}
        >
          {isKo ? '연결 프로그램으로 열기' : 'Open in App'}
        </button>
      </div>
      <hr className="w95-ie-hr" />
      {node.kind === 'image' && node.content.startsWith('data:image/') ? (
        <img src={node.content} alt={node.name} className="w95-ie-local-img" />
      ) : (
        <pre className="w95-ie-pre">{node.content}</pre>
      )}
    </div>
  )
}

/** Renders the resolved 1997 retro web page or local Virtual FS index inside IE 4.0. */
export function RetroPageView({ ctx }: { ctx: RetroPageContext }) {
  const isKo = ctx.locale === 'ko'
  const rawUrl = ctx.url
  const lower = rawUrl.trim().toLowerCase()

  if (lower === 'about:blank') {
    return <div className="w95-ie-page w95-ie-page--white" />
  }

  if (lower === OFFLINE_URL) {
    return (
      <div
        className="w95-ie-page w95-ie-page--white"
        style={{ maxWidth: 460, padding: '24px 20px', fontSize: 12, lineHeight: 1.5 }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <svg
            width="26"
            height="32"
            viewBox="0 0 26 32"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          >
            <polygon points="1,1 18,1 25,8 25,31 1,31" fill="#ffffff" stroke="#000000" strokeWidth="1" />
            <polygon points="18,1 18,8 25,8" fill="#c0c0c0" stroke="#000000" strokeWidth="1" />
            <rect x="11" y="9" width="4" height="4" fill="#0000ff" />
            <rect x="9" y="15" width="6" height="2" fill="#0000ff" />
            <rect x="11" y="17" width="4" height="8" fill="#0000ff" />
            <rect x="9" y="25" width="8" height="2" fill="#0000ff" />
          </svg>
          <h1
            className="w95-ie-h1"
            style={{
              fontSize: 17,
              fontWeight: 400,
              margin: 0,
              color: '#000000',
              fontFamily: 'Verdana, Arial, Gulim, sans-serif',
            }}
          >
            {isKo ? '페이지를 표시할 수 없습니다.' : 'The page cannot be displayed'}
          </h1>
        </div>

        <p style={{ margin: '0 0 12px' }}>
          {isKo
            ? '찾고 있는 페이지가 현재 사용할 수 없습니다. 웹 사이트에 기술적인 문제가 발생했거나 브라우저 설정을 조정해야 합니다.'
            : 'The page you are looking for is currently unavailable. The Web site might be experiencing technical difficulties, or you may need to adjust your browser settings.'}
        </p>

        <hr className="w95-ie-hr" />

        <p style={{ margin: '12px 0 6px' }}>
          {isKo ? '다음을 시도하십시오:' : 'Please try the following:'}
        </p>
        <ul className="w95-ie-list" style={{ margin: '0 0 14px', paddingLeft: 22 }}>
          <li>
            <a
              href="#refresh"
              className="w95-ie-link"
              style={{ color: '#ff0000' }}
              onClick={(e) => {
                e.preventDefault()
                ctx.navigate(OFFLINE_URL)
              }}
            >
              {isKo ? '새로 고침' : 'Refresh'}
            </a>
            {isKo
              ? ' 단추를 클릭하거나 나중에 다시 시도하십시오.'
              : ' button, or try again later.'}
          </li>
          <li>
            {isKo
              ? '주소 표시줄에 입력한 페이지 주소가 올바른지 확인하십시오.'
              : 'If you typed the page address in the Address bar, make sure that it is spelled correctly.'}
          </li>
          <li>
            {isKo ? (
              <>
                연결 설정을 확인하려면 <strong>도구</strong> 메뉴에서{' '}
                <strong>인터넷 옵션</strong>을 클릭하십시오. <strong>연결</strong> 탭에서{' '}
                <strong>설정</strong>을 클릭하십시오. 설정이 LAN(로컬 영역 네트워크) 관리자 또는
                ISP(인터넷 서비스 공급자)에서 제공한 설정과 일치해야 합니다.
              </>
            ) : (
              <>
                To check your connection settings, click the <strong>Tools</strong> menu, and then
                click <strong>Internet Options</strong>. On the <strong>Connections</strong> tab,
                click <strong>Settings</strong>. The settings should match those provided by your
                local area network (LAN) administrator or Internet service provider (ISP).
              </>
            )}
          </li>
          <li>
            {isKo ? (
              <>
                오프라인 레트로 웹 페이지(
                <RetroLink href={HOME_URL} ctx={ctx}>
                  Windows 95 시작 페이지
                </RetroLink>
                ,{' '}
                <RetroLink href={SEARCH_URL} ctx={ctx}>
                  Yahoo! 97
                </RetroLink>
                ,{' '}
                <RetroLink href={KOREA_URL} ctx={ctx}>
                  코넷 97
                </RetroLink>
                )로 이동하려면 링크를 클릭하십시오.
              </>
            ) : (
              <>
                To browse built-in offline retro pages, click{' '}
                <RetroLink href={HOME_URL} ctx={ctx}>
                  Windows 95 Start Page
                </RetroLink>
                ,{' '}
                <RetroLink href={SEARCH_URL} ctx={ctx}>
                  Yahoo! 97
                </RetroLink>
                , or{' '}
                <RetroLink href={KOREA_URL} ctx={ctx}>
                  KORNET 97
                </RetroLink>
                .
              </>
            )}
          </li>
        </ul>

        <p style={{ margin: '18px 0 0', color: '#000000' }}>
          {isKo
            ? '서버를 찾을 수 없거나 DNS 오류입니다'
            : 'Cannot find server or DNS Error'}
          <br />
          Internet Explorer
        </p>
      </div>
    )
  }

  if (lower.startsWith('file:///')) {
    return <LocalFsView ctx={ctx} />
  }

  if (
    lower === HOME_URL.toLowerCase() ||
    lower === 'http://home.microsoft.com/' ||
    lower === 'http://www.microsoft.com/'
  ) {
    return (
      <div className="w95-ie-page w95-ie-page--white">
        <div className="w95-ie-ms-banner">
          <div className="w95-ie-ms-flag" aria-hidden="true">
            <span style={{ background: '#ff0000' }} />
            <span style={{ background: '#00c000' }} />
            <span style={{ background: '#0080ff' }} />
            <span style={{ background: '#ffff00' }} />
          </div>
          <div>
            <div className="w95-ie-ms-title">
              Microsoft Internet Start - <span>Windows 95</span>
            </div>
            <div className="w95-ie-ms-sub">
              {isKo
                ? '월드 와이드 웹(WWW)에 오신 것을 환영합니다! (IE 4.0 한글판)'
                : 'Where do you want to go today? (Internet Explorer 4.0)'}
            </div>
          </div>
        </div>

        <div className="w95-ie-ms-searchbox">
          <strong>{isKo ? '웹 검색 (Yahoo! 97):' : 'Search the Web (Yahoo! 97):'}</strong>
          <QuickSearchForm ctx={ctx} buttonLabel={isKo ? '검색' : 'Search'} />
        </div>

        <div className="w95-ie-two-col">
          <div className="w95-ie-box">
            <h2 className="w95-ie-box__title">
              {isKo ? '추천 레트로 사이트 (1997)' : "Best of the Web '97"}
            </h2>
            <ul className="w95-ie-list">
              <li>
                <RetroLink href={SEARCH_URL} ctx={ctx}>
                  <strong>Yahoo!</strong>
                </RetroLink>{' '}
                - {isKo ? '전 세계 웹 디렉토리 및 검색 엔진' : 'The original 1997 Web directory & search'}
              </li>
              <li>
                <RetroLink href={KOREA_URL} ctx={ctx}>
                  <strong>{isKo ? '코넷(KORNET) 97' : 'KORNET 97 (Korea Portal)'}</strong>
                </RetroLink>{' '}
                - {isKo ? '대한민국 인터넷 안내 및 PC통신 소식' : '1997 Korean web guide & dial-up bulletin'}
              </li>
              <li>
                <RetroLink href={GEOCITIES_URL} ctx={ctx}>
                  <strong>GeoCities SiliconValley 9595</strong>
                </RetroLink>{' '}
                - {isKo ? '별빛 배경 90년대 개인 홈페이지' : 'Authentic 90s personal homepage & WebRing'}
              </li>
              <li>
                <RetroLink href={GUESTBOOK_URL} ctx={ctx}>
                  <strong>{isKo ? '추억의 방명록' : 'Retro Guestbook'}</strong>
                </RetroLink>{' '}
                - {isKo ? '방문 인사를 직접 남겨보세요!' : 'Sign the guestbook (saved locally!)'}
              </li>
              <li>
                <RetroLink href={DOWNLOADS_URL} ctx={ctx}>
                  <strong>DOWNLOAD.COM (Win95)</strong>
                </RetroLink>{' '}
                - {isKo ? 'C:\\My Documents로 자료 직접 다운로드' : 'Download 1997 guides to C:\\My Documents'}
              </li>
              <li>
                <RetroLink href={NEWS_URL} ctx={ctx}>
                  <strong>CNN Interactive 1997</strong>
                </RetroLink>{' '}
                - {isKo ? '펜티엄 MMX·56K 모뎀·딥블루 특집' : '1997 Tech & World headlines'}
              </li>
            </ul>
          </div>

          <div className="w95-ie-box">
            <h2 className="w95-ie-box__title">
              {isKo ? '오늘의 Windows 95 팁' : 'Windows 95 Tip of the Day'}
            </h2>
            <p className="w95-ie-small">
              {isKo
                ? '주소 표시줄에 "yahoo", "kornet", "geocities", "guestbook" 또는 "C:\\"를 입력하고 Enter를 누르면 빠르게 이동할 수 있습니다!'
                : 'Type "yahoo", "geocities", "guestbook", "downloads", or "C:\\" in the Address bar to jump straight there!'}
            </p>
            <hr className="w95-ie-hr" />
            <div className="w95-ie-small">
              <strong>{isKo ? '로컬 탐색:' : 'Local Drive:'}</strong>{' '}
              <RetroLink href={LOCAL_ROOT_URL} ctx={ctx}>
                file:///C:/
              </RetroLink>
            </div>
            <div className="w95-ie-counter-wrap">
              <span>{isKo ? '방문자 수:' : 'Visitors:'}</span>
              <span className="w95-ie-led-counter">
                {String(ctx.hitCount).padStart(6, '0')}
              </span>
            </div>
          </div>
        </div>

        <hr className="w95-ie-hr" />
        <div className="w95-ie-footer-badges">
          <span className="w95-ie-badge">Best viewed with IE 4.0</span>
          <span className="w95-ie-badge">800×600 Enhanced</span>
          <span className="w95-ie-badge">28.8 kbps Ready</span>
        </div>
      </div>
    )
  }

  if (lower.startsWith('http://www.yahoo.com')) {
    const qMatch = rawUrl.match(/[?&]q=([^&]+)/i)
    const query = qMatch ? decodeURIComponent(qMatch[1]) : ''
    const qLower = query.trim().toLowerCase()
    const matches = qLower
      ? SEARCH_INDEX.filter(
          (item) =>
            item.titleEn.toLowerCase().includes(qLower) ||
            item.titleKo.toLowerCase().includes(qLower) ||
            item.descEn.toLowerCase().includes(qLower) ||
            item.descKo.toLowerCase().includes(qLower) ||
            item.keywords.toLowerCase().includes(qLower),
        )
      : []

    return (
      <div className="w95-ie-page w95-ie-page--white">
        <div className="w95-ie-center">
          <div className="w95-ie-yahoo-logo">YAHOO!</div>
          <div className="w95-ie-yahoo-sub">
            <RetroLink href={NEWS_URL} ctx={ctx}>
              {isKo ? '뉴스 헤드라인' : "What's New"}
            </RetroLink>
            {' - '}
            <RetroLink href={GEOCITIES_URL} ctx={ctx}>
              {isKo ? '인기 홈피' : "What's Cool"}
            </RetroLink>
            {' - '}
            <RetroLink href={DOWNLOADS_URL} ctx={ctx}>
              {isKo ? '자료실' : 'Win95 Files'}
            </RetroLink>
            {' - '}
            <RetroLink href={KOREA_URL} ctx={ctx}>
              {isKo ? '한국 코넷' : 'Korea'}
            </RetroLink>
          </div>
          <div className="w95-ie-yahoo-search">
            <QuickSearchForm
              ctx={ctx}
              initialQuery={query}
              buttonLabel={isKo ? '검색' : 'Search'}
            />
          </div>
        </div>

        <hr className="w95-ie-hr" />

        {query ? (
          <div>
            <h2 className="w95-ie-h2">
              {isKo
                ? `"${query}" 검색 결과 (${matches.length}건)`
                : `Search Results for "${query}" (${matches.length} matches)`}
            </h2>
            {matches.length === 0 ? (
              <p>
                {isKo
                  ? '일치하는 1997년 웹사이트를 찾지 못했습니다. "게임", "자료실", "코넷", "방명록", "뉴스" 등으로 검색해 보세요.'
                  : 'No matching 1997 sites found. Try searching for "games", "download", "korea", "guestbook", or "news".'}
              </p>
            ) : (
              <ul className="w95-ie-list">
                {matches.map((m) => (
                  <li key={m.url}>
                    <RetroLink href={m.url} ctx={ctx}>
                      <strong>{isKo ? m.titleKo : m.titleEn}</strong>
                    </RetroLink>
                    <div className="w95-ie-small">{isKo ? m.descKo : m.descEn}</div>
                    <div className="w95-ie-url-hint">{m.url}</div>
                  </li>
                ))}
              </ul>
            )}
            <p className="w95-ie-small">
              <RetroLink href={SEARCH_URL} ctx={ctx}>
                {isKo ? '← Yahoo! 전체 디렉토리로' : '← Back to Yahoo! Directory'}
              </RetroLink>
            </p>
          </div>
        ) : (
          <div className="w95-ie-yahoo-dir">
            <ul>
              <li>
                <RetroLink href={NEWS_URL} ctx={ctx}>
                  <strong>{isKo ? '뉴스와 미디어 (News)' : 'News and Media'}</strong>
                </RetroLink>
                <div className="w95-ie-small">CNN 1997, Tech Headlines, Deep Blue</div>
              </li>
              <li>
                <RetroLink href={DOWNLOADS_URL} ctx={ctx}>
                  <strong>{isKo ? '컴퓨터와 인터넷 (Computers)' : 'Computers and Internet'}</strong>
                </RetroLink>
                <div className="w95-ie-small">Windows 95, Shareware, HTML 3.2, Modems</div>
              </li>
              <li>
                <RetroLink href={GEOCITIES_URL} ctx={ctx}>
                  <strong>{isKo ? '오락과 게임 (Entertainment)' : 'Entertainment & Games'}</strong>
                </RetroLink>
                <div className="w95-ie-small">GeoCities, Solitaire, Minesweeper, MIDI</div>
              </li>
              <li>
                <RetroLink href={HOME_URL} ctx={ctx}>
                  <strong>{isKo ? '비즈니스와 소프트웨어' : 'Business and Economy'}</strong>
                </RetroLink>
                <div className="w95-ie-small">Microsoft, Netscape, Silicon Valley</div>
              </li>
            </ul>
            <ul>
              <li>
                <RetroLink href={KOREA_URL} ctx={ctx}>
                  <strong>{isKo ? '지역별 - 대한민국 (Regional: Korea)' : 'Regional - Korea'}</strong>
                </RetroLink>
                <div className="w95-ie-small">KORNET 97, Hitel, Chollian, Nownuri</div>
              </li>
              <li>
                <RetroLink href={GUESTBOOK_URL} ctx={ctx}>
                  <strong>{isKo ? '커뮤니티와 방명록 (Society)' : 'Society and Culture'}</strong>
                </RetroLink>
                <div className="w95-ie-small">Guestbooks, WebRings, Pen Pals</div>
              </li>
              <li>
                <RetroLink href={LOCAL_ROOT_URL} ctx={ctx}>
                  <strong>{isKo ? '내 컴퓨터 파일 (Local C:\\)' : 'Reference - Local Disk C:\\'}</strong>
                </RetroLink>
                <div className="w95-ie-small">My Documents, Windows, Readme.txt</div>
              </li>
            </ul>
          </div>
        )}
      </div>
    )
  }

  if (lower.startsWith('http://www.kornet.nm.kr')) {
    return (
      <div className="w95-ie-page w95-ie-page--kornet">
        <div className="w95-ie-kornet-head">
          <div className="w95-ie-kornet-logo">KORNET 97</div>
          <div>
            <strong>{isKo ? '대한민국 인터넷 종합 안내소' : 'Korea Internet Information Portal (1997)'}</strong>
            <div className="w95-ie-small">
              {isKo
                ? '한국통신 코넷 · 01410 / 33.6K PPP 접속 지원'
                : 'Korea Telecom KORNET · 33.6K PPP Dial-up Ready'}
            </div>
          </div>
        </div>

        <hr className="w95-ie-hr" />

        <table className="w95-ie-table w95-ie-table--bordered">
          <tbody>
            <tr>
              <th style={{ width: '28%' }}>{isKo ? '웹 디렉토리' : 'Web Guide'}</th>
              <td>
                <RetroLink href={SEARCH_URL} ctx={ctx}>
                  Yahoo! 97
                </RetroLink>
                {' · '}
                <RetroLink href={HOME_URL} ctx={ctx}>
                  Microsoft Start
                </RetroLink>
                {' · '}
                <RetroLink href={NEWS_URL} ctx={ctx}>
                  CNN 1997
                </RetroLink>
              </td>
            </tr>
            <tr>
              <th>{isKo ? '개인 홈페이지 / 방명록' : 'Homepages'}</th>
              <td>
                <RetroLink href={GEOCITIES_URL} ctx={ctx}>
                  {isKo ? '사이버 홈 9595 (인기!)' : "Cyber Home '97 (Hot!)"}
                </RetroLink>
                {' · '}
                <RetroLink href={GUESTBOOK_URL} ctx={ctx}>
                  {isKo ? '방명록 남기기' : 'Sign Guestbook'}
                </RetroLink>
              </td>
            </tr>
            <tr>
              <th>{isKo ? '공개 자료실 (PDS)' : 'Shareware PDS'}</th>
              <td>
                <RetroLink href={DOWNLOADS_URL} ctx={ctx}>
                  {isKo ? 'Windows 95 팁 & HTML 강좌 다운로드' : 'Win95 Tips & HTML 3.2 Guides'}
                </RetroLink>
              </td>
            </tr>
            <tr>
              <th>{isKo ? 'PC통신 3사 접속' : 'Korean BBS Access'}</th>
              <td className="w95-ie-small">
                <a
                  href="#hitel"
                  onClick={(e) => {
                    e.preventDefault()
                    ctx.openApp('msdos', { pcCommService: 'hitel' })
                  }}
                >
                  {isKo
                    ? 'MS-DOS에서 하이텔(01410) · 천리안(01420) · 나우누리(01440) 바로 접속 »'
                    : 'Connect via MS-DOS - 하이텔(01410) · 천리안(01420) · 나우누리(01440) »'}
                </a>
                <br />
                <span>
                  {isKo
                    ? '(MS-DOS 프롬프트에서 hitel / chollian / nownuri 입력)'
                    : '(Type hitel / chollian / nownuri in MS-DOS Prompt)'}
                </span>
              </td>
            </tr>
          </tbody>
        </table>

        <div className="w95-ie-notice-box">
          <strong>{isKo ? '[공지] ' : '[Notice] '}</strong>
          {isKo
            ? '본 사이트는 640×480 이상 해상도와 Internet Explorer 4.0 한글판에 최적화되어 있습니다. 모뎀 전화요금에 유의하세요!'
            : 'Optimized for 640×480+ resolution and Internet Explorer 4.0. Watch your dial-up phone bill!'}
        </div>
      </div>
    )
  }

  if (lower === GEOCITIES_URL.toLowerCase() || lower === 'http://www.geocities.com/siliconvalley/9595') {
    return (
      <div className="w95-ie-page w95-ie-page--geocities">
        <div className="w95-ie-center">
          <div className="w95-ie-geo-title">
            {isKo ? '★~ 사이버 홈 1997에 오신 걸 환영합니다! ~★' : "~*~ Welcome to Alex's Cyber Home '97 ~*~"}
          </div>
          <div className="w95-ie-marquee-track">
            <div className="w95-ie-marquee-text">
              {isKo
                ? '★★★ 안녕하세요! 여기는 GeoCities SiliconValley 9595번지입니다! 가시기 전에 방명록에 꼭 인사 남겨주세요~ ★★★'
                : '★★★ Welcome to GeoCities SiliconValley #9595! Best viewed in Internet Explorer 4.0 at 800x600! Don’t forget to sign my Guestbook! ★★★'}
            </div>
          </div>
          <div className="w95-ie-rainbow-hr" />
        </div>

        <div className="w95-ie-construction">
          <span className="w95-ie-hazard" />
          <strong>
            {isKo
              ? ' 공사중 (UNDER CONSTRUCTION) - 새 MIDI 음악 곧 추가 예정! '
              : ' UNDER CONSTRUCTION - More animated GIFs & MIDI coming soon! '}
          </strong>
          <span className="w95-ie-hazard" />
        </div>

        <div className="w95-ie-geo-grid">
          <div className="w95-ie-geo-card">
            <h3>{isKo ? '★ 내가 좋아하는 Win95 프로그램 ★' : '★ Launch My Favorite Win95 Apps ★'}</h3>
            <ul>
              <li>
                <button
                  type="button"
                  className="w95-ie-geo-action"
                  onClick={() => ctx.openApp('solitaire')}
                >
                  {isKo ? '카드놀이 (Solitaire) 바로 실행!' : 'Play Solitaire now!'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="w95-ie-geo-action"
                  onClick={() => ctx.openApp('minesweeper')}
                >
                  {isKo ? '지뢰찾기 (Minesweeper) 도전하기' : 'Play Minesweeper!'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="w95-ie-geo-action"
                  onClick={() => ctx.openApp('paint')}
                >
                  {isKo ? '그림판으로 픽셀아트 그리기' : 'Draw Pixel Art in MS Paint'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="w95-ie-geo-action"
                  onClick={() => ctx.openApp('msdos')}
                >
                  {isKo ? 'MS-DOS 프롬프트 열기' : 'Open MS-DOS Prompt'}
                </button>
              </li>
            </ul>
          </div>

          <div className="w95-ie-geo-card">
            <h3>{isKo ? '★ 추천 링크 & 방명록 ★' : '★ Cool Links & Guestbook ★'}</h3>
            <ul>
              <li>
                <RetroLink href={GUESTBOOK_URL} ctx={ctx} className="w95-ie-link--neon">
                  {isKo ? '▶ 내 방명록에 글 남기기!' : '▶ Sign My Guestbook!'}
                </RetroLink>
              </li>
              <li>
                <RetroLink href={DOWNLOADS_URL} ctx={ctx} className="w95-ie-link--neon">
                  {isKo ? '▶ Win95 비기/HTML 자료실' : '▶ Win95 Shareware & HTML Guides'}
                </RetroLink>
              </li>
              <li>
                <RetroLink href={KOREA_URL} ctx={ctx} className="w95-ie-link--neon">
                  {isKo ? '▶ 코넷 97 포털로 이동' : '▶ KORNET 97 Portal'}
                </RetroLink>
              </li>
              <li>
                <RetroLink href={SEARCH_URL} ctx={ctx} className="w95-ie-link--neon">
                  {isKo ? '▶ Yahoo! 97에서 검색' : '▶ Search on Yahoo! 97'}
                </RetroLink>
              </li>
            </ul>
          </div>
        </div>

        <div className="w95-ie-center w95-ie-geo-foot">
          <div className="w95-ie-counter-wrap">
            <span>{isKo ? '당신은 ' : 'You are visitor #'}</span>
            <span className="w95-ie-led-counter">{String(ctx.hitCount).padStart(6, '0')}</span>
            <span>{isKo ? ' 번째 방문자입니다!' : '!'}</span>
          </div>
          <div className="w95-ie-webring">
            [
            <RetroLink href={HOME_URL} ctx={ctx} className="w95-ie-link--neon">
              {isKo ? '◀ 이전 사이트' : '◀ Prev'}
            </RetroLink>
            {' | '}
            <strong>Win95 WebRing</strong>
            {' | '}
            <RetroLink href={NEWS_URL} ctx={ctx} className="w95-ie-link--neon">
              {isKo ? '다음 사이트 ▶' : 'Next ▶'}
            </RetroLink>
            ]
          </div>
        </div>
      </div>
    )
  }

  if (lower.startsWith(GUESTBOOK_URL.toLowerCase())) {
    return <GuestbookView ctx={ctx} />
  }

  if (lower.startsWith('http://www.download.com')) {
    return <DownloadsView ctx={ctx} />
  }

  if (lower.startsWith('http://www.cnn.com')) {
    return (
      <div className="w95-ie-page w95-ie-page--white">
        <div className="w95-ie-cnn-bar">
          <span className="w95-ie-cnn-logo">CNN</span>
          <span>INTERACTIVE - {isKo ? '1997년 11월호' : 'November 1997 Edition'}</span>
        </div>
        <div className="w95-ie-two-col">
          <div>
            <h1 className="w95-ie-h1-serif">
              {isKo
                ? 'Internet Explorer 4.0 출시, 웹 브라우저 전쟁 본격화'
                : 'Internet Explorer 4.0 Debuts as Browser Wars Heat Up'}
            </h1>
            <p>
              {isKo
                ? '마이크로소프트가 Windows 95용 Internet Explorer 4.0을 무료 배포하며 Netscape Communicator 4.0과 정면 승부에 나섰습니다. 새로운 툴바 디자인, Active Desktop과 향상된 DHTML 렌더링이 주목받고 있습니다.'
                : 'Microsoft has released Internet Explorer 4.0 free for Windows 95 users, introducing a redesigned toolbar, Active Desktop, and DHTML support to rival Netscape Communicator 4.0.'}
            </p>
            <hr className="w95-ie-hr" />
            <h2 className="w95-ie-h2">
              {isKo
                ? '56K 모뎀 본격 보급, 인터넷 속도 두 배로'
                : '56K Modems Bringing Twice the Speed of 28.8K'}
            </h2>
            <p className="w95-ie-small">
              {isKo
                ? '기존 28.8kbps·33.6kbps 전화선 모뎀의 한계를 넘어 최대 56kbps 다운로드 속도를 구현하는 신형 모뎀이 본격 출시되며 PC통신·인터넷 이용자들의 기대를 모으고 있습니다.'
                : 'Hardware makers are shipping 56 kbps analog modems to home PCs, delivering faster image downloads without requiring pricey ISDN lines.'}
            </p>
          </div>
          <div className="w95-ie-box">
            <h2 className="w95-ie-box__title">{isKo ? '1997 주요 단신' : 'In Brief - 1997'}</h2>
            <ul className="w95-ie-list w95-ie-small">
              <li>
                <strong>Pentium MMX 200MHz & 32MB RAM</strong>:{' '}
                {isKo ? 'Windows 95 멀티미디어와 IE 4.0에 최적의 사양으로 평가' : 'The dream setup for smooth Windows 95 multimedia and IE 4.0.'}
              </li>
              <li>
                <strong>Deep Blue Defeats Kasparov</strong>:{' '}
                {isKo ? 'IBM 체스 슈퍼컴퓨터, 1997년 5월 세계 챔피언 상대로 역사적 승리 기록' : 'IBM chess supercomputer defeats the world champion in May 1997.'}
              </li>
              <li>
                <strong>CD-ROM 16배속 시대</strong>:{' '}
                {isKo ? '멀티미디어 백과사전과 게임이 플로피에서 CD로 완전 전환' : '16x CD-ROM drives replace stacks of 3.5-inch floppy disks.'}
              </li>
            </ul>
            <hr className="w95-ie-hr" />
            <p className="w95-ie-small">
              <RetroLink href={HOME_URL} ctx={ctx}>
                {isKo ? '← 시작 페이지로 돌아가기' : '← Back to Start Page'}
              </RetroLink>
            </p>
          </div>
        </div>
      </div>
    )
  }

  const isFutureSite = FUTURE_SITES.some((host) => lower.includes(host))
  const errTitle = isKo ? '페이지를 표시할 수 없습니다' : 'The page cannot be displayed'
  return (
    <div className="w95-ie-page w95-ie-page--white">
      <div className="w95-ie-error-head">
        <span className="w95-ie-error-icon">!</span>
        <h1 className="w95-ie-h1">{errTitle}</h1>
      </div>
      <p>
        {isKo
          ? `현재 요청하신 주소(${rawUrl})에 연결할 수 없습니다. 오프라인 레트로 웹 모드에서는 내장된 1997년 사이트와 로컬 파일(file:///C:/)을 탐색할 수 있습니다.`
          : `The page you are looking for (${rawUrl}) is currently unavailable. In Offline Retro Web mode, you can browse the built-in 1997 sites and local Virtual FS files.`}
      </p>

      {isFutureSite && (
        <div className="w95-ie-notice-box">
          <strong>{isKo ? '⏰ 지금은 1997년입니다!' : '⏰ Hey, it is still 1997!'}</strong>
          <br />
          {isKo
            ? '입력하신 웹사이트는 아직 이 세상에 발명되지 않았습니다. 대신 Yahoo! 97 디렉토리를 이용해 보세요!'
            : "That website hasn't even been invented yet in 1997! Try browsing Yahoo! 97 instead."}
        </div>
      )}

      <hr className="w95-ie-hr" />
      <p>
        <strong>{isKo ? '다음 페이지를 시도해 보세요:' : 'Please try one of the following:'}</strong>
      </p>
      <ul className="w95-ie-list">
        <li>
          <RetroLink href={HOME_URL} ctx={ctx}>
            {HOME_URL}
          </RetroLink>
        </li>
        <li>
          <RetroLink href={SEARCH_URL} ctx={ctx}>
            {SEARCH_URL} (Yahoo! 97)
          </RetroLink>
        </li>
        <li>
          <RetroLink href={KOREA_URL} ctx={ctx}>
            {KOREA_URL} ({isKo ? '코넷 97' : 'KORNET 97'})
          </RetroLink>
        </li>
        <li>
          <RetroLink href={GEOCITIES_URL} ctx={ctx}>
            {GEOCITIES_URL} (GeoCities)
          </RetroLink>
        </li>
        <li>
          <RetroLink href={DOWNLOADS_URL} ctx={ctx}>
            {DOWNLOADS_URL} ({isKo ? 'Win95 자료실' : 'Win95 Downloads'})
          </RetroLink>
        </li>
      </ul>
    </div>
  )
}
