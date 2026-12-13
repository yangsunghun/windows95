export type PcCommServiceId = 'hitel' | 'chollian' | 'nownuri'

export type PcCommService = {
  id: PcCommServiceId
  name: string
  dialNumber: string
  operator: string
  slogan: string
  bannerAscii: string[]
}

export type BbsBoardId = 'notice' | 'free' | 'story'

export type BbsPost = {
  id: number
  board: BbsBoardId
  author: string
  date: string
  views: number
  title: string
  body: string
}

export type PdsFile = {
  id: number
  fileName: string
  sizeLabel: string
  date: string
  uploader: string
  downloads: number
  desc: string
  content: string
}

export type GuestbookLine = {
  id: number
  author: string
  date: string
  message: string
}

export type PcCommStorage = {
  service: PcCommServiceId
  userId: string
  userPosts: BbsPost[]
  guestbook: GuestbookLine[]
}

export const PC_COMM_STORAGE_KEY = 'w95.pccomm.v1'

export const PC_COMM_SERVICES: readonly PcCommService[] = [
  {
    id: 'hitel',
    name: '하이텔 (HiTEL)',
    dialNumber: '01410',
    operator: '한국PC통신(주)',
    slogan: '정보의 바다, 하이텔에 오신 것을 환영합니다!',
    bannerAscii: [
      '  ██╗  ██╗██╗████████╗███████╗██╗     ',
      '  ██║  ██║██║╚══██╔══╝██╔════╝██║     ',
      '  ███████║██║   ██║   █████╗  ██║     ',
      '  ██╔══██║██║   ██║   ██╔══╝  ██║     ',
      '  ██║  ██║██║   ██║   ███████╗███████╗',
      '  ╚═╝  ╚═╝╚═╝   ╚═╝   ╚══════╝╚══════╝',
    ],
  },
  {
    id: 'chollian',
    name: '천리안 (Chollian)',
    dialNumber: '01420',
    operator: '(주)데이콤',
    slogan: '열린 세상, 꿈의 통신 — 데이콤 천리안',
    bannerAscii: [
      '   ██████╗██╗  ██╗ ██████╗ ██╗     ██╗     ██╗ █████╗ ███╗   ██╗',
      '  ██╔════╝██║  ██║██╔═══██╗██║     ██║     ██║██╔══██╗████╗  ██║',
      '  ██║     ███████║██║   ██║██║     ██║     ██║███████║██╔██╗ ██║',
      '  ██║     ██╔══██║██║   ██║██║     ██║     ██║██╔══██║██║╚██╗██║',
      '  ╚██████╗██║  ██║╚██████╔╝███████╗███████╗██║██║  ██║██║ ╚████║',
      '   ╚═════╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚══════╝╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝',
    ],
  },
  {
    id: 'nownuri',
    name: '나우누리 (Nownuri)',
    dialNumber: '01440',
    operator: '(주)나우콤',
    slogan: '젊음과 자유의 공간 — 나우누리',
    bannerAscii: [
      '  ███╗   ██╗ ██████╗ ██╗    ██╗███╗   ██╗██╗   ██╗██████╗ ██╗',
      '  ████╗  ██║██╔═══██╗██║    ██║████╗  ██║██║   ██║██╔══██╗██║',
      '  ██╔██╗ ██║██║   ██║██║ █╗ ██║██╔██╗ ██║██║   ██║██████╔╝██║',
      '  ██║╚██╗██║██║   ██║██║███╗██║██║╚██╗██║██║   ██║██╔══██╗██║',
      '  ██║ ╚████║╚██████╔╝╚███╔███╔╝██║ ╚████║╚██████╔╝██║  ██║██║',
      '  ╚═╝  ╚═══╝ ╚═════╝  ╚══╝╚══╝ ╚═╝  ╚═══╝ ╚═════╝ ╚═╝  ╚═╝╚═╝',
    ],
  },
]

export const SEED_BBS_POSTS: readonly BbsPost[] = [
  {
    id: 101,
    board: 'notice',
    author: '시삽(SYSOP)',
    date: '97/10/15',
    views: 1428,
    title: '[필독] 33.6Kbps 고속 모뎀 회선 증설 및 접속 안내',
    body: `안녕하세요. 회원 여러분!

보다 쾌적한 PC통신 환경 제공을 위해 전국 주요 지역 33.6Kbps(V.34+)
고속 회선을 2,000회선 추가 증설하였습니다.

  * 전국 단일 접속번호: 01410 / 01420 / 01440
  * 모뎀 초기화 명령어: AT&F&C1&D2
  * 권장 통신 프로그램: 이야기 7.3 / 새롬 데이터맨 97 / 하이퍼터미널
  * 야간 할인 시간대: 평일 21:00 ~ 익일 08:00 (전화요금 30% 할인)

통화료 절약을 위해 자료실 대용량 파일은 야간 시간대에 ZMODEM으로
받으시길 권장합니다. 항상 이용해 주셔서 감사합니다. ^^`,
  },
  {
    id: 102,
    board: 'notice',
    author: '운영자',
    date: '97/10/11',
    views: 982,
    title: '[공지] 건전한 통신 예절 — PC통신 네티켓 5계명',
    body: `즐거운 PC통신 문화를 만들어가기 위한 네티켓 5계명입니다.

  1. 화면 너머에도 사람이 있습니다. 고운 말과 존댓말을 씁시다.
  2. 게시판 성격에 맞는 글을 올리고, 제목은 내용을 알기 쉽게 씁시다.
  3. 자료실 자료를 받을 때는 감사의 한마디(리플)를 남깁시다.
  4. 공개 대화실에서는 도배나 욕설을 삼갑시다.
  5. 통신 중 가족이 전화기를 들지 않도록 미리 알려줍시다! ^^

모두가 즐거운 통신 생활 되세요!`,
  },
  {
    id: 103,
    board: 'notice',
    author: '시삽(SYSOP)',
    date: '97/09/28',
    views: 745,
    title: '[안내] Windows 95 + IE 4.0 인터넷 연동 서비스 개시',
    body: `Windows 95 사용자분들을 위한 PPP 다이얼업 인터넷 연동이 개시되었습니다.
바탕화면의 [Internet Explorer] 아이콘을 실행하시면 KORNET 97 포털과
웹 서핑을 바로 체험하실 수 있습니다.

물론 빠르고 정겨운 파란 화면 PC통신도 계속 사랑해 주세요!`,
  },
  {
    id: 201,
    board: 'free',
    author: '펜티엄97',
    date: '97/10/18',
    views: 312,
    title: '용산에서 펜티엄 MMX 200MHz + 램 32MB 업글했습니다!!',
    body: `드디어 486 DX2-66 탈출했습니다 ㅠㅠ
오늘 용산 선인상가 발품 팔아서 펜티엄 MMX 200에
EDO 램 32MB, 사운드블라스터 16, 16배속 시디롬까지 맞춰왔네요.

윈도우 95 부팅 속도가 완전 신세계입니다!!
특히 지뢰찾기랑 카드놀이가 날아다니네요 ㅋㅋ
이제 곧 나온다는 스타크래프트도 거뜬하겠죠? ^^`,
  },
  {
    id: 202,
    board: 'free',
    author: '전화요금폭탄',
    date: '97/10/16',
    views: 489,
    title: '어제 자료실 받다가 어머니가 전화기 드셔서 끊겼습니다 ㅠㅠ',
    body: `3MB짜리 미디 음악 모음집 33.6K 모뎀으로 18분째 받고 있었는데
94%에서 거실 전화기를 드시는 바람에 NO CARRIER 떴네요...

다행히 ZMODEM 이어받기 지원되는 자료실이라 살았습니다 휴;;
근데 이번 달 전화요금 고지서 벌써부터 무섭네요.
다들 밤 9시 넘어서 접속하시죠? ㅠㅠ`,
  },
  {
    id: 203,
    board: 'free',
    author: '별빛소녀',
    date: '97/10/14',
    views: 267,
    title: '요즘 유행하는 삐삐(호출기) 숫자 암호 정리해봤어요 ^^',
    body: `다들 삐삐 하나씩 차고 다니시죠? 친구들이랑 자주 쓰는 숫자 모음입니다~

  * 8282 : 빨리빨리
  * 486  : 사랑해 (획수!)
  * 1004 : 천사
  * 7942 : 친구사이
  * 1010235 : 열렬히 사모해
  * 0124 : 영원히 사랑해

더 재미있는 숫자 암호 아시는 분 계시면 자유게시판에 올려주세요! 방가방가 ^^`,
  },
  {
    id: 204,
    board: 'free',
    author: '바람돌이',
    date: '97/10/12',
    views: 198,
    title: '이번 주 토요일 강남역 PC통신 동호회 정모(벙개) 공지!',
    body: `안녕하세요! 컴퓨터 사랑방 시삽 바람돌이입니다.
이번 주 토요일 오후 4시 강남역 뉴욕제과 앞에서 정모(벙개) 합니다!

  - 일시: 1997년 10월 25일(토) 오후 4시
  - 장소: 강남역 뉴욕제과 앞 (삐삐 호출 환영)
  - 회비: 5,000원 (학생 할인)

처음 오시는 분도 대환영입니다! 채팅방에서 먼저 인사 나눠요~`,
  },
  {
    id: 301,
    board: 'story',
    author: '은빛기사',
    date: '97/10/17',
    views: 615,
    title: '[연재소설] 푸른 화면 너머의 왕국 — 제1화: 새벽 두 시의 모뎀 소리',
    body: `"삐이이익— 치지직— 끄르르륵..."

모두가 잠든 새벽 두 시. 방 안의 15인치 CRT 모니터가 짙은 파란빛으로
어둠을 물들였다. 스피커에서 흘러나오던 모뎀의 요란한 교신음이 멈추고,
화면 상단에 선명한 흰 글씨가 떠올랐다.

  [ CONNECT 33600 / V.34 ]

"드디어 열렸군..."

소년은 키보드 위에 두 손을 올렸다. 파란 화면 너머에는 아직 아무도
가보지 못한 거대한 사이버 왕국의 문이 기다리고 있었다.

  (제2화에 계속... 리플 많이 달아주시면 내일 바로 올립니다! ^^)`,
  },
  {
    id: 302,
    board: 'story',
    author: '도스매니아',
    date: '97/10/13',
    views: 504,
    title: '[유머] 1997년 PC통신 초보자 vs 고수 구별법 ㅋㅋ',
    body: `1. 모뎀 연결음을 들었을 때
   - 초보자: "어! 컴퓨터 고장난 거 아냐?!"
   - 고수:   "음, 이번엔 33.6K로 깔끔하게 붙었군." (소리로 속도 판별)

2. 화면에 "NO CARRIER"가 떴을 때
   - 초보자: 모니터 전원을 껐다 켠다.
   - 고수:   거실로 뛰어가며 "엄마!! 전화기 내려놔요!!"

3. 글의 마지막 인사
   - 초보자: 안녕히 계십시오.
   - 고수:   그럼 이만 총총... 즐통하세요~ ^^/

다들 몇 개나 해당되시나요? ㅋㅋㅋ`,
  },
  {
    id: 303,
    board: 'story',
    author: '하이텔지기',
    date: '97/10/09',
    views: 378,
    title: '[읽을거리] 알아두면 쓸모있는 90년대 PC통신 용어사전',
    body: `처음 접속하신 분들을 위한 PC통신 필수 용어 정리입니다!

  * 방가방가 : 반갑습니다의 친근한 인사말
  * 즐통     : 즐거운 통신 되세요
  * 시삽     : SYSOP(System Operator), 동호회나 게시판 운영자
  * 잠수     : 대화방에 들어와 있지만 아무 말도 없는 상태
  * 벙개     : 번개처럼 갑자기 모이는 오프라인 모임
  * 갈무리   : 화면의 글 내용을 텍스트 파일로 저장하는 것
  * 도배     : 같은 글을 연속으로 올려 화면을 채우는 행위 (금지!)

오늘도 모두 즐통하세요! ^^`,
  },
]

export const PDS_FILES: readonly PdsFile[] = [
  {
    id: 1,
    fileName: 'WIN95_속도최적화_팁.txt',
    sizeLabel: '2.4 KB',
    date: '97/10/16',
    uploader: '펜티엄97',
    downloads: 842,
    desc: '윈도우 95 메모리/디스크/모뎀 최적화 실전 팁 모음',
    content: `============================================================
  [PC통신 공개자료실] Windows 95 속도 최적화 실전 팁 (1997)
============================================================

1. 디스크 캐시(VCACHE) 최적화
   - RAM 32MB 이상 환경에서는 SYSTEM.INI의 [vcache] 항목을
     정리하면 스왑 파일 과다 사용을 줄일 수 있습니다.

2. 불필요한 시작 프로그램 정리
   - 시작 -> 프로그램 -> 시작 프로그램 폴더에서 자주 쓰지
     않는 유틸리티를 빼두면 부팅이 훨씬 빨라집니다.

3. 33.6K 모뎀 통신 속도 향상
   - 제어판 -> 모뎀 -> 포트 최대 속도를 57600 또는 115200bps로
     설정하고 FIFO 버퍼를 최대로 올리세요.

4. 바탕화면 배경은 가볍게!
   - 256컬러 환경에서는 단색 청록(#008080)이나 가벼운 패턴이
     메모리를 가장 적게 차지합니다.

다운로드해 주셔서 감사합니다! - PC통신 공개자료실(PDS)
`,
  },
  {
    id: 2,
    fileName: 'ASCII_아트_모음집.txt',
    sizeLabel: '1.9 KB',
    date: '97/10/14',
    uploader: '아스키장인',
    downloads: 619,
    desc: 'PC통신 인사말에 바로 복사해 쓰는 레트로 ASCII 아트',
    content: `============================================================
     ★ 1997 PC통신 레트로 ASCII 아트 모음집 ★
============================================================

[1] 반가운 인사 (컴퓨터)
     ___________________
    |  _______________  |
    | |  방가방가 ^^  | |
    | |  CONNECT 33.6 | |
    | |_______________| |
    |___________________|
          ___| |___
         /_________\\

[2] 커피 한 잔의 여유
          ( (
           ) )
        ........
        |      |]
        \\      /
         '----'
     새벽 통신엔 믹스커피!

[3] 사랑의 하트
       .:::.   .:::.
      :::::::.:::::::
      :::::::::::::::
      ':::::::::::::'
        ':::::::::'
          ':::::'
            ':'

자유롭게 퍼가셔서 게시판 서명에 사용해 주세요! ^^
`,
  },
  {
    id: 3,
    fileName: '1997_컴퓨터_용어사전.txt',
    sizeLabel: '2.1 KB',
    date: '97/10/10',
    uploader: '도스매니아',
    downloads: 531,
    desc: '도스·윈도우95·모뎀·PC통신 필수 용어 해설집',
    content: `============================================================
        1997 PC통신 필수 컴퓨터 용어사전 (요약판)
============================================================

- bps (bits per second): 모뎀 통신 속도 단위. 14400, 28800, 33600 등.
- ZMODEM: 전송 도중 끊겨도 이어받기가 가능한 고속 파일전송 규약.
- AT 명령어: 헤이즈 호환 모뎀 제어 명령 (ATZ 초기화, ATDT 전화걸기).
- HBIOS: 도스 환경에서 16×16 한글 비트맵 폰트를 표시하던 바이오스.
- 갈무리(Capture): PC통신 화면을 파일로 기록하여 보관하는 기능.
- 시삽(SYSOP): 게시판·동호회 관리 운영자.

- 자료 제공: 한국 PC통신 공개자료실 (1997)
`,
  },
  {
    id: 4,
    fileName: 'PC통신_명령어_치트시트.txt',
    sizeLabel: '1.5 KB',
    date: '97/10/05',
    uploader: '시삽(SYSOP)',
    downloads: 477,
    desc: '하이텔·천리안·나우누리 공통 이동 단축 명령어 정리',
    content: `============================================================
          PC통신 단축 명령어 치트시트 (공통)
============================================================

  1 ~ 6    : 해당 메뉴 또는 게시물 번호 선택
  T        : 초기 화면(Top Menu)으로 이동
  P        : 이전 화면(Previous) / 목록으로 돌아가기
  N        : 다음 글(Next) 보기
  B        : 이전 글(Back) 보기
  W        : 새 글 쓰기(Write)
  GO FREE  : 자유게시판 바로가기
  GO PDS   : 공개자료실 바로가기
  GO CHAT  : 동호회 채팅방 바로가기
  X / BYE  : 통신 접속 종료

마우스 클릭과 키보드 명령어 모두 지원합니다! ^^
`,
  },
]

export const SEED_GUESTBOOK: readonly GuestbookLine[] = [
  { id: 1, author: '바람돌이', date: '97/10/18', message: '파란 화면 보니 옛날 생각 나네요! 다들 즐통하세요~ ^^' },
  { id: 2, author: '별빛소녀', date: '97/10/17', message: '01410 모뎀 소리 듣고 눈물 날 뻔 ㅠㅠ 방가방가!' },
  { id: 3, author: '펜티엄97', date: '97/10/16', message: '윈도우 95에서 하이텔 접속 성공!! 화이팅입니다!' },
  { id: 4, author: '은빛기사', date: '97/10/15', message: '새벽 2시 감성 최고네요. 이야기 7.3 추억 돋습니다.' },
]

export const CHAT_BOT_REPLIES: readonly { author: string; text: string }[] = [
  { author: '바람돌이', text: '방가방가!! 오늘 모뎀 상태 좋으신가요? ^^' },
  { author: '별빛소녀', text: '오~ 반가워요! 저도 방금 33.6K로 들어왔어요~' },
  { author: '펜티엄97', text: 'ㅋㅋ 맞아요, 역시 밤 9시 지나야 전화요금이 덜 나오죠!' },
  { author: '도스매니아', text: '공개자료실(4번)에 윈도우 95 최적화 팁 올려뒀으니 받아보세요!' },
  { author: '바람돌이', text: '이번 주 토요일 강남역 정모(벙개) 오실 분 계신가요? ^^/' },
  { author: '별빛소녀', text: '파란 화면에 HBIOS 폰트 보니까 진짜 1997년으로 돌아간 기분이에요~' },
]

export function getServiceById(id: PcCommServiceId): PcCommService {
  return PC_COMM_SERVICES.find((s) => s.id === id) ?? PC_COMM_SERVICES[0]
}

export function resolvePcCommCommand(
  rawCmd: string,
  args: readonly string[] = [],
): PcCommServiceId | null {
  const cmd = rawCmd.trim().toLowerCase()
  if (
    cmd === 'hitel' ||
    cmd === '01410' ||
    cmd === 'bbs' ||
    cmd === 'iyagi' ||
    cmd === 'iyagi.exe' ||
    cmd === 'pccomm'
  ) {
    return 'hitel'
  }
  if (cmd === 'chollian' || cmd === '01420') {
    return 'chollian'
  }
  if (cmd === 'nownuri' || cmd === '01440') {
    return 'nownuri'
  }
  if (cmd === 'atdt') {
    const dial = (args[0] ?? '').replace(/[^0-9]/g, '')
    if (dial === '01410') return 'hitel'
    if (dial === '01420') return 'chollian'
    if (dial === '01440') return 'nownuri'
    if (dial.length > 0) return 'hitel'
  }
  return null
}

export function loadPcCommStorage(): PcCommStorage {
  try {
    const raw = window.localStorage.getItem(PC_COMM_STORAGE_KEY)
    if (!raw) {
      return {
        service: 'hitel',
        userId: 'guest',
        userPosts: [],
        guestbook: [...SEED_GUESTBOOK],
      }
    }
    const parsed = JSON.parse(raw) as Partial<PcCommStorage>
    const service: PcCommServiceId =
      parsed.service === 'chollian' || parsed.service === 'nownuri' ? parsed.service : 'hitel'
    const userId =
      typeof parsed.userId === 'string' && parsed.userId.trim().length > 0
        ? parsed.userId.trim().slice(0, 16)
        : 'guest'
    const userPosts: BbsPost[] = Array.isArray(parsed.userPosts)
      ? parsed.userPosts.map((p) => {
          const legacy = p as BbsPost & { titleKo?: string; bodyKo?: string }
          return {
            ...legacy,
            title: legacy.title ?? legacy.titleKo ?? '',
            body: legacy.body ?? legacy.bodyKo ?? '',
          }
        })
      : []
    const guestbook =
      Array.isArray(parsed.guestbook) && parsed.guestbook.length > 0
        ? parsed.guestbook
        : [...SEED_GUESTBOOK]
    return { service, userId, userPosts, guestbook }
  } catch {
    return {
      service: 'hitel',
      userId: 'guest',
      userPosts: [],
      guestbook: [...SEED_GUESTBOOK],
    }
  }
}

export function savePcCommStorage(data: PcCommStorage): void {
  try {
    window.localStorage.setItem(PC_COMM_STORAGE_KEY, JSON.stringify(data))
  } catch {
    // ignore storage errors
  }
}

export function formatRetroDate(): string {
  const now = new Date()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  return `97/${mm}/${dd}`
}
