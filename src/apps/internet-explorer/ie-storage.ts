export type IeFavorite = {
  id: string
  title: string
  url: string
}

export type GuestbookEntry = {
  id: string
  name: string
  email: string
  message: string
  date: string
}

export const OFFLINE_URL = 'about:offline'
export const HOME_URL = 'http://home.microsoft.com/welcome.htm'
export const SEARCH_URL = 'http://www.yahoo.com/'
export const KOREA_URL = 'http://www.kornet.nm.kr/'
export const GEOCITIES_URL = 'http://www.geocities.com/SiliconValley/9595/'
export const GUESTBOOK_URL = 'http://www.geocities.com/SiliconValley/9595/guestbook.htm'
export const DOWNLOADS_URL = 'http://www.download.com/win95/'
export const NEWS_URL = 'http://www.cnn.com/1997/'
export const LOCAL_ROOT_URL = 'file:///C:/'

export const DEFAULT_FAVORITES: readonly IeFavorite[] = [
  { id: 'fav-home', title: 'Windows 95 Start Page', url: HOME_URL },
  { id: 'fav-yahoo', title: 'Yahoo! - 1997 Web Directory', url: SEARCH_URL },
  { id: 'fav-kornet', title: 'KORNET 97 (한국 웹 안내)', url: KOREA_URL },
  { id: 'fav-geo', title: "GeoCities - Cyber Home '97", url: GEOCITIES_URL },
  { id: 'fav-guest', title: 'Retro Guestbook (방명록)', url: GUESTBOOK_URL },
  { id: 'fav-dl', title: 'Win95 Shareware Downloads', url: DOWNLOADS_URL },
  { id: 'fav-cnn', title: 'CNN Interactive 1997', url: NEWS_URL },
]

export const DEFAULT_GUESTBOOK: readonly GuestbookEntry[] = [
  {
    id: 'gb-1',
    name: '김민수 (PC통신: minsu97)',
    email: 'minsu97@hitel.net',
    message: '홈페이지 정말 멋지네요! 33.6K 모뎀으로 들어왔는데 배경 별이 반짝거려서 최고입니다. 제 홈피에도 놀러오세요~',
    date: '1997-11-18',
  },
  {
    id: 'gb-2',
    name: 'Sarah_SiliconValley',
    email: 'sarah@geocities.com',
    message: 'Cool site!! Added you to my Netscape & IE 4.0 bookmarks. Love the Windows 95 tips!',
    date: '1997-10-14',
  },
  {
    id: 'gb-3',
    name: '하이텔 동호회지기',
    email: 'sysop@kornet.nm.kr',
    message: 'Internet Explorer 4.0 한글판으로 테스트해봤습니다. 800x600 해상도에서 아주 깔끔하게 보이네요!',
    date: '1997-10-02',
  },
]

const FAV_KEY = 'w95.ie.favorites.v2'
const GB_KEY = 'w95.ie.guestbook.v2'
const HITS_KEY = 'w95.ie.hits.v1'

export function loadFavorites(): IeFavorite[] {
  try {
    const raw = window.localStorage.getItem(FAV_KEY)
    if (!raw) return [...DEFAULT_FAVORITES]
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [...DEFAULT_FAVORITES]
    return parsed.filter(
      (item): item is IeFavorite =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.url === 'string',
    )
  } catch {
    return [...DEFAULT_FAVORITES]
  }
}

export function saveFavorites(items: readonly IeFavorite[]): void {
  try {
    window.localStorage.setItem(FAV_KEY, JSON.stringify(items))
  } catch {
    // ignore quota errors
  }
}

export function loadGuestbook(): GuestbookEntry[] {
  try {
    const raw = window.localStorage.getItem(GB_KEY)
    if (!raw) return [...DEFAULT_GUESTBOOK]
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [...DEFAULT_GUESTBOOK]
    return parsed.filter(
      (item): item is GuestbookEntry =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.message === 'string',
    )
  } catch {
    return [...DEFAULT_GUESTBOOK]
  }
}

export function saveGuestbook(entries: readonly GuestbookEntry[]): void {
  try {
    window.localStorage.setItem(GB_KEY, JSON.stringify(entries))
  } catch {
    // ignore quota errors
  }
}

export function incrementHitCounter(): number {
  const base = 4828
  try {
    const raw = window.localStorage.getItem(HITS_KEY)
    const curr = raw ? Number.parseInt(raw, 10) : base
    const next = Number.isFinite(curr) && curr >= base ? curr + 1 : base + 1
    window.localStorage.setItem(HITS_KEY, String(next))
    return next
  } catch {
    return base + 1
  }
}

/** Normalizes user-typed URLs and friendly 90s shortcuts into canonical retro URLs. */
export function normalizeIeUrl(rawInput: string): string {
  const trimmed = rawInput.trim()
  if (!trimmed) return HOME_URL

  const lower = trimmed.toLowerCase()
  if (lower === 'about:blank') return 'about:blank'
  if (lower.startsWith('file:///') || lower.startsWith('c:\\') || lower.startsWith('c:/')) {
    if (lower.startsWith('file:///')) return trimmed
    return `file:///${trimmed.replace(/\\/g, '/')}`
  }

  // Friendly shortcuts
  if (lower === 'home' || lower === 'welcome' || lower === 'microsoft' || lower === 'msn') {
    return HOME_URL
  }
  if (lower === 'yahoo' || lower === 'yahoo.com' || lower === 'www.yahoo.com' || lower === 'search') {
    return SEARCH_URL
  }
  if (lower === 'kornet' || lower === 'korea' || lower === 'kornet.nm.kr' || lower === 'www.kornet.nm.kr') {
    return KOREA_URL
  }
  if (lower === 'geocities' || lower === 'geocities.com' || lower === 'www.geocities.com') {
    return GEOCITIES_URL
  }
  if (lower === 'guestbook' || lower === '방명록') {
    return GUESTBOOK_URL
  }
  if (lower === 'download' || lower === 'downloads' || lower === 'download.com' || lower === 'www.download.com') {
    return DOWNLOADS_URL
  }
  if (lower === 'cnn' || lower === 'news' || lower === 'cnn.com' || lower === 'www.cnn.com') {
    return NEWS_URL
  }

  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    return trimmed
  }

  return `http://${trimmed}`
}

export type RetroPageMeta = {
  title: string
  sourceHtml: string
}

export function getRetroPageMeta(rawUrl: string, locale: 'en' | 'ko'): RetroPageMeta {
  const isKo = locale === 'ko'
  const lower = rawUrl.trim().toLowerCase()

  if (lower === 'about:blank') {
    return {
      title: 'about:blank',
      sourceHtml: '<html><head><title>about:blank</title></head><body></body></html>',
    }
  }
  if (lower === OFFLINE_URL) {
    const title = isKo ? '페이지를 표시할 수 없습니다' : 'Cannot find server'
    return {
      title,
      sourceHtml: `<html><head><title>${title}</title></head><body><h1>${title}</h1><p>${isKo ? '인터넷 연결이 되지 않았습니다.' : 'You are not connected to the Internet.'}</p></body></html>`,
    }
  }
  if (lower.startsWith('file:///')) {
    return {
      title: rawUrl,
      sourceHtml: `<!-- Local Virtual File System view: ${rawUrl} -->`,
    }
  }
  if (
    lower === HOME_URL.toLowerCase() ||
    lower === 'http://home.microsoft.com/' ||
    lower === 'http://www.microsoft.com/'
  ) {
    const title = isKo ? 'Windows 95 시작 페이지' : 'Welcome to Windows 95 Web'
    return {
      title,
      sourceHtml: `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 3.2//EN">
<html>
<head><title>${title}</title></head>
<body bgcolor="#FFFFFF" text="#000000" link="#0000FF" vlink="#800080">
  <table width="100%" bgcolor="#000080" cellpadding="8">
    <tr><td><font color="#FFFFFF" size="5"><b>Microsoft Internet Start - Windows 95</b></font></td></tr>
  </table>
  <p>Welcome to the World Wide Web via Internet Explorer 4.0!</p>
  <ul>
    <li><a href="${SEARCH_URL}">Yahoo! 1997 Web Directory</a></li>
    <li><a href="${KOREA_URL}">KORNET 97 Korea Portal</a></li>
    <li><a href="${GEOCITIES_URL}">GeoCities Cyber Home '97</a></li>
    <li><a href="${DOWNLOADS_URL}">Windows 95 Shareware Downloads</a></li>
  </ul>
</body>
</html>`,
    }
  }
  if (lower.startsWith('http://www.yahoo.com')) {
    const qMatch = rawUrl.match(/[?&]q=([^&]+)/i)
    const query = qMatch ? decodeURIComponent(qMatch[1]) : ''
    const title = query ? `Yahoo! Search: ${query}` : 'Yahoo! (1997)'
    return {
      title,
      sourceHtml: `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 3.2//EN">
<html><head><title>${title}</title></head>
<body bgcolor="#FFFFFF">
  <center>
    <font color="#CC0000" size="7" face="Times New Roman"><b>YAHOO!</b></font>
    <p>1997 World Wide Web Directory</p>
  </center>
</body></html>`,
    }
  }
  if (lower.startsWith('http://www.kornet.nm.kr')) {
    const title = isKo ? '코넷(KORNET) 97 - 대한민국 인터넷 안내' : 'KORNET 97 - Korea Web Directory'
    return {
      title,
      sourceHtml: `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 3.2//EN">
<html><head><title>${title}</title></head>
<body bgcolor="#F0F4FF">
  <h1>KORNET 97 - 한국통신 인터넷 안내</h1>
  <p>1997년 대한민국 대표 인터넷 관문</p>
</body></html>`,
    }
  }
  if (lower === GEOCITIES_URL.toLowerCase() || lower === 'http://www.geocities.com/siliconvalley/9595') {
    const title = isKo
      ? "사이버 홈 '97 - GeoCities SiliconValley"
      : "Cyber Home '97 - GeoCities SiliconValley"
    return {
      title,
      sourceHtml: `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 3.2//EN">
<html><head><title>${title}</title></head>
<body bgcolor="#000033" text="#FFFFCC" link="#00FFFF" vlink="#FF80FF">
  <center>
    <h1>~*~ Welcome to My Cyber Home '97 ~*~</h1>
    <marquee>Thanks for visiting SiliconValley/9595! Sign my Guestbook!</marquee>
  </center>
</body></html>`,
    }
  }
  if (lower.startsWith(GUESTBOOK_URL.toLowerCase())) {
    const title = isKo ? '추억의 방명록 (1997)' : 'Retro Guestbook (1997)'
    return {
      title,
      sourceHtml: `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 3.2//EN">
<html><head><title>${title}</title></head>
<body bgcolor="#E0E0E0"><h1>Guestbook</h1><form method="POST">...</form></body></html>`,
    }
  }
  if (lower.startsWith('http://www.download.com')) {
    const title = isKo ? 'DOWNLOAD.COM - Windows 95 자료실' : 'DOWNLOAD.COM - Win95 Shareware'
    return {
      title,
      sourceHtml: `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 3.2//EN">
<html><head><title>${title}</title></head>
<body bgcolor="#FFFFFF"><h1>DOWNLOAD.COM Win95 Archive</h1></body></html>`,
    }
  }
  if (lower.startsWith('http://www.cnn.com')) {
    const title = isKo ? 'CNN 1997 - 테크놀로지 & 세계 뉴스' : 'CNN Interactive - 1997 Headlines'
    return {
      title,
      sourceHtml: `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 3.2//EN">
<html><head><title>${title}</title></head>
<body bgcolor="#FFFFFF"><h1>CNN Interactive 1997</h1></body></html>`,
    }
  }

  const errTitle = isKo ? '페이지를 표시할 수 없습니다' : 'The page cannot be displayed'
  return {
    title: errTitle,
    sourceHtml: `<html><head><title>${errTitle}</title></head><body><h1>${errTitle}</h1><p>${rawUrl}</p></body></html>`,
  }
}
