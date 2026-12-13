import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import { FS_FOLDER_ID } from '../../fs'
import { useFs } from '../../fs/use-fs'
import { playSound } from '../../lib/sound-engine'
import {
  CHAT_BOT_REPLIES,
  formatRetroDate,
  getServiceById,
  loadPcCommStorage,
  PC_COMM_SERVICES,
  PDS_FILES,
  savePcCommStorage,
  SEED_BBS_POSTS,
  type BbsBoardId,
  type BbsPost,
  type GuestbookLine,
  type PcCommServiceId,
  type PdsFile,
} from './bbs-data'
import { playModemHandshake, type ModemAudioHandle } from './modem-audio'

type TerminalView =
  | { kind: 'dialing' }
  | { kind: 'login' }
  | { kind: 'main' }
  | { kind: 'board'; board: BbsBoardId }
  | { kind: 'post'; board: BbsBoardId; postId: number }
  | { kind: 'write'; board: BbsBoardId }
  | { kind: 'pds' }
  | { kind: 'chat' }
  | { kind: 'guestbook' }

type ChatLine = {
  id: number
  time: string
  author: string
  text: string
  system?: boolean
}

type DownloadState = {
  file: PdsFile
  progress: number
  doneNodeId: string | null
}

export type PcCommTerminalProps = {
  initialService: PcCommServiceId
  onServiceChange?: (serviceId: PcCommServiceId) => void
  onExit: (summaryLine: string) => void
  openFsNode?: (nodeId: string) => void
}

function nowTimeStr(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function getBoardTitle(board: BbsBoardId): string {
  switch (board) {
    case 'notice':
      return '1. 공지사항 (NOTICE)'
    case 'free':
      return '2. 자유게시판 (FREE)'
    case 'story':
      return '3. 유머 / 이야기 (STORY)'
  }
}

export function PcCommTerminal({
  initialService,
  onServiceChange,
  onExit,
  openFsNode,
}: PcCommTerminalProps) {
  const { createFile } = useFs()

  const initialStorage = useMemo(() => loadPcCommStorage(), [])

  const [serviceId, setServiceId] = useState<PcCommServiceId>(initialService)
  const [userId, setUserId] = useState<string>(initialStorage.userId)
  const [loginIdInput, setLoginIdInput] = useState<string>(initialStorage.userId)
  const [loginPwInput, setLoginPwInput] = useState<string>('******')
  const [userPosts, setUserPosts] = useState<BbsPost[]>(initialStorage.userPosts)
  const [guestbook, setGuestbook] = useState<GuestbookLine[]>(initialStorage.guestbook)

  const [view, setView] = useState<TerminalView>({ kind: 'dialing' })
  const [dialLines, setDialLines] = useState<string[]>(['ATZ'])
  const [modemSoundOn, setModemSoundOn] = useState(true)
  const [connectedSec, setConnectedSec] = useState(0)

  const [cmdInput, setCmdInput] = useState('')
  const [cmdNotice, setCmdNotice] = useState<string | null>(null)
  const [writeTitle, setWriteTitle] = useState('')
  const [writeBody, setWriteBody] = useState('')
  const [guestInput, setGuestInput] = useState('')
  const [chatInput, setChatInput] = useState('')
  const [chatLines, setChatLines] = useState<ChatLine[]>(() => [
    {
      id: 1,
      time: nowTimeStr(),
      author: 'SYSTEM',
      text: '*** [윈도우95/컴퓨터 사랑방] 대화실에 입장하셨습니다. (/who:접속자, /x:나가기)',
      system: true,
    },
    {
      id: 2,
      time: nowTimeStr(),
      author: '바람돌이',
      text: '방가방가 ^^ 어서오세요! 오늘 PC통신 속도 쾌적하네요~',
    },
    {
      id: 3,
      time: nowTimeStr(),
      author: '별빛소녀',
      text: '안녕하세요~ 대화창에 아무 말이나 입력해보세요 ^^',
    },
  ])
  const [botIndex, setBotIndex] = useState(0)
  const [downloadState, setDownloadState] = useState<DownloadState | null>(null)

  const modemAudioRef = useRef<ModemAudioHandle | null>(null)
  const dialTimersRef = useRef<number[]>([])
  const downloadTimerRef = useRef<number | null>(null)
  const chatReplyTimerRef = useRef<number | null>(null)
  const screenRef = useRef<HTMLDivElement | null>(null)
  const cmdInputRef = useRef<HTMLInputElement | null>(null)
  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const dialTriggerRef = useRef(0)

  const service = getServiceById(serviceId)
  const isOnline = view.kind !== 'dialing'

  useEffect(() => {
    savePcCommStorage({
      service: serviceId,
      userId,
      userPosts,
      guestbook,
    })
  }, [serviceId, userId, userPosts, guestbook])

  useEffect(() => {
    onServiceChange?.(serviceId)
  }, [onServiceChange, serviceId])

  const clearDialTimers = useCallback(() => {
    for (const id of dialTimersRef.current) {
      window.clearTimeout(id)
    }
    dialTimersRef.current = []
    if (modemAudioRef.current) {
      modemAudioRef.current.stop()
      modemAudioRef.current = null
    }
  }, [])

  const scheduleDialTimers = useCallback(
    (target: ReturnType<typeof getServiceById>, playAudio: boolean) => {
      const seqId = ++dialTriggerRef.current
      modemAudioRef.current = playModemHandshake(target.dialNumber, playAudio)

      const steps: [number, string][] = [
        [350, 'OK'],
        [650, 'AT&F&C1&D2 S7=60'],
        [900, 'OK'],
        [1150, `ATDT ${target.dialNumber}  (${target.name})`],
        [1850, '신호음 대기 중... (RINGING)'],
        [2450, '모뎀 교신 중... 삐이이익~ 치지직~ (V.34 HANDSHAKE)'],
        [3350, 'CONNECT 33600 / ARQ / V.34 / LAPM / V.42BIS'],
        [3750, `${target.operator} 호스트에 접속되었습니다.`],
      ]

      for (const [delay, line] of steps) {
        const tid = window.setTimeout(() => {
          if (dialTriggerRef.current !== seqId) return
          setDialLines((prev) => [...prev, line])
        }, delay)
        dialTimersRef.current.push(tid)
      }

      const finishId = window.setTimeout(() => {
        if (dialTriggerRef.current !== seqId) return
        setView({ kind: 'login' })
      }, 4200)
      dialTimersRef.current.push(finishId)
    },
    [],
  )

  const startDialSequence = useCallback(
    (targetServiceId: PcCommServiceId, playAudio: boolean) => {
      clearDialTimers()
      const target = getServiceById(targetServiceId)
      setServiceId(targetServiceId)
      setConnectedSec(0)
      setCmdNotice(null)
      setDownloadState(null)
      setView({ kind: 'dialing' })
      setDialLines(['ATZ'])
      scheduleDialTimers(target, playAudio)
    },
    [clearDialTimers, scheduleDialTimers],
  )

  useEffect(() => {
    scheduleDialTimers(getServiceById(initialService), true)
    return () => {
      clearDialTimers()
      if (downloadTimerRef.current !== null) window.clearInterval(downloadTimerRef.current)
      if (chatReplyTimerRef.current !== null) window.clearTimeout(chatReplyTimerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!isOnline) return
    const id = window.setInterval(() => {
      setConnectedSec((s) => s + 1)
    }, 1000)
    return () => window.clearInterval(id)
  }, [isOnline])

  useEffect(() => {
    if (view.kind === 'chat') {
      chatEndRef.current?.scrollIntoView({ block: 'end' })
    }
  }, [chatLines, view.kind])

  useEffect(() => {
    if (screenRef.current && view.kind !== 'chat') {
      screenRef.current.scrollTop = 0
    }
  }, [view])

  const skipDialing = useCallback(() => {
    clearDialTimers()
    playSound('click')
    setView({ kind: 'login' })
  }, [clearDialTimers])

  const handleExitToDos = useCallback(() => {
    clearDialTimers()
    if (downloadTimerRef.current !== null) {
      window.clearInterval(downloadTimerRef.current)
      downloadTimerRef.current = null
    }
    if (chatReplyTimerRef.current !== null) {
      window.clearTimeout(chatReplyTimerRef.current)
      chatReplyTimerRef.current = null
    }
    playSound('ding')
    onExit(`NO CARRIER — ${service.name}(${service.dialNumber}) 접속을 종료했습니다.`)
  }, [clearDialTimers, onExit, service.dialNumber, service.name])

  const allPosts = useMemo(() => [...userPosts, ...SEED_BBS_POSTS], [userPosts])

  const getBoardPosts = useCallback(
    (board: BbsBoardId) => allPosts.filter((p) => p.board === board),
    [allPosts],
  )

  const handleLoginSubmit = (e?: FormEvent) => {
    if (e) e.preventDefault()
    const cleanId = loginIdInput.trim() || 'guest'
    setUserId(cleanId)
    setLoginIdInput(cleanId)
    setCmdNotice(null)
    playSound('chimes')
    setView({ kind: 'main' })
  }

  const handleStartDownload = useCallback(
    (file: PdsFile) => {
      if (downloadTimerRef.current !== null) {
        window.clearInterval(downloadTimerRef.current)
        downloadTimerRef.current = null
      }
      setDownloadState({ file, progress: 4, doneNodeId: null })
      let pct = 4
      downloadTimerRef.current = window.setInterval(() => {
        pct = Math.min(100, pct + Math.floor(14 + Math.random() * 18))
        if (pct >= 100) {
          if (downloadTimerRef.current !== null) {
            window.clearInterval(downloadTimerRef.current)
            downloadTimerRef.current = null
          }
          const created = createFile({
            parentId: FS_FOLDER_ID.MY_DOCUMENTS,
            name: file.fileName,
            kind: 'text',
            content: file.content,
          })
          playSound('chimes')
          setDownloadState({ file, progress: 100, doneNodeId: created?.id ?? null })
        } else {
          setDownloadState({ file, progress: pct, doneNodeId: null })
        }
      }, 180)
    },
    [createFile],
  )

  const handleCreatePost = (e: FormEvent, board: BbsBoardId) => {
    e.preventDefault()
    const title = writeTitle.trim()
    const body = writeBody.trim()
    if (!title || !body) {
      setCmdNotice('제목과 내용을 모두 입력해 주세요.')
      return
    }
    const nextId = Math.max(400, ...allPosts.map((p) => p.id)) + 1
    const newPost: BbsPost = {
      id: nextId,
      board,
      author: userId,
      date: formatRetroDate(),
      views: 1,
      title,
      body,
    }
    setUserPosts((prev) => [newPost, ...prev])
    setWriteTitle('')
    setWriteBody('')
    setCmdNotice('게시물이 등록되었습니다!')
    playSound('chimes')
    setView({ kind: 'board', board })
  }

  const handleSendChat = (e: FormEvent) => {
    e.preventDefault()
    const msg = chatInput.trim()
    if (!msg) return
    setChatInput('')

    const lower = msg.toLowerCase()
    if (lower === '/x' || lower === '/quit' || lower === '/exit') {
      setView({ kind: 'main' })
      return
    }
    if (lower === '/clear') {
      setChatLines([])
      return
    }
    if (lower === '/who') {
      setChatLines((prev) => [
        ...prev,
        {
          id: Date.now(),
          time: nowTimeStr(),
          author: 'SYSTEM',
          text: `현재 접속자(4명): ${userId}, 바람돌이, 별빛소녀, 펜티엄97`,
          system: true,
        },
      ])
      return
    }

    const myLine: ChatLine = {
      id: Date.now(),
      time: nowTimeStr(),
      author: userId,
      text: msg,
    }
    setChatLines((prev) => [...prev, myLine])

    const picked = CHAT_BOT_REPLIES[botIndex % CHAT_BOT_REPLIES.length]
    setBotIndex((idx) => idx + 1)

    if (chatReplyTimerRef.current !== null) {
      window.clearTimeout(chatReplyTimerRef.current)
    }
    chatReplyTimerRef.current = window.setTimeout(() => {
      setChatLines((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          time: nowTimeStr(),
          author: picked.author,
          text: picked.text,
        },
      ])
    }, 750)
  }

  const handleAddGuestbook = (e: FormEvent) => {
    e.preventDefault()
    const msg = guestInput.trim()
    if (!msg) return
    const nextId = Math.max(10, ...guestbook.map((g) => g.id)) + 1
    setGuestbook((prev) => [
      { id: nextId, author: userId, date: formatRetroDate(), message: msg },
      ...prev,
    ])
    setGuestInput('')
    playSound('ding')
  }

  const handleNavigateBack = useCallback(() => {
    setCmdNotice(null)
    if (view.kind === 'post' || view.kind === 'write') {
      setView({ kind: 'board', board: view.board })
    } else if (
      view.kind === 'board' ||
      view.kind === 'pds' ||
      view.kind === 'chat' ||
      view.kind === 'guestbook'
    ) {
      setView({ kind: 'main' })
    }
  }, [view])

  const executeCommand = useCallback(
    (raw: string) => {
      const cmd = raw.trim().toUpperCase()
      setCmdNotice(null)
      if (!cmd) return

      if (cmd === 'X' || cmd === 'BYE' || cmd === 'EXIT' || cmd === 'QUIT') {
        handleExitToDos()
        return
      }
      if (cmd === 'T' || cmd === 'TOP' || cmd === 'MAIN') {
        setView({ kind: 'main' })
        return
      }
      if (cmd === 'P' || cmd === 'PREV' || cmd === 'BACK') {
        handleNavigateBack()
        return
      }
      if (cmd === 'GO NOTICE' || cmd === 'GO 1') {
        setView({ kind: 'board', board: 'notice' })
        return
      }
      if (cmd === 'GO FREE' || cmd === 'GO 2') {
        setView({ kind: 'board', board: 'free' })
        return
      }
      if (cmd === 'GO STORY' || cmd === 'GO 3') {
        setView({ kind: 'board', board: 'story' })
        return
      }
      if (cmd === 'GO PDS' || cmd === 'GO 4') {
        setView({ kind: 'pds' })
        return
      }
      if (cmd === 'GO CHAT' || cmd === 'GO 5') {
        setView({ kind: 'chat' })
        return
      }
      if (cmd === 'GO GUEST' || cmd === 'GO 6') {
        setView({ kind: 'guestbook' })
        return
      }

      if (view.kind === 'main') {
        if (cmd === '1') return setView({ kind: 'board', board: 'notice' })
        if (cmd === '2') return setView({ kind: 'board', board: 'free' })
        if (cmd === '3') return setView({ kind: 'board', board: 'story' })
        if (cmd === '4') return setView({ kind: 'pds' })
        if (cmd === '5') return setView({ kind: 'chat' })
        if (cmd === '6') return setView({ kind: 'guestbook' })
      }

      if (view.kind === 'board') {
        if (cmd === 'W' || cmd === 'WRITE') {
          setWriteTitle('')
          setWriteBody('')
          setView({ kind: 'write', board: view.board })
          return
        }
        const num = Number(cmd)
        const posts = getBoardPosts(view.board)
        if (Number.isInteger(num) && num >= 1 && num <= posts.length) {
          setView({ kind: 'post', board: view.board, postId: posts[num - 1].id })
          return
        }
      }

      if (view.kind === 'post') {
        const posts = getBoardPosts(view.board)
        const idx = posts.findIndex((p) => p.id === view.postId)
        if (cmd === 'N' || cmd === 'NEXT') {
          if (idx >= 0 && idx < posts.length - 1) {
            setView({ kind: 'post', board: view.board, postId: posts[idx + 1].id })
          } else {
            setCmdNotice('마지막 게시물입니다.')
          }
          return
        }
        if (cmd === 'B') {
          if (idx > 0) {
            setView({ kind: 'post', board: view.board, postId: posts[idx - 1].id })
          } else {
            setCmdNotice('첫 번째 게시물입니다.')
          }
          return
        }
      }

      if (view.kind === 'pds') {
        const num = Number(cmd)
        if (Number.isInteger(num) && num >= 1 && num <= PDS_FILES.length) {
          handleStartDownload(PDS_FILES[num - 1])
          return
        }
      }

      setCmdNotice(`알 수 없는 명령어입니다: "${raw}" (1~6, T:초기, P:이전, W:쓰기, X:DOS복귀)`)
    },
    [getBoardPosts, handleExitToDos, handleNavigateBack, handleStartDownload, view],
  )

  const handleCmdSubmit = (e: FormEvent) => {
    e.preventDefault()
    const val = cmdInput
    setCmdInput('')
    executeCommand(val)
  }

  const currentBoardPosts =
    view.kind === 'board' || view.kind === 'post' ? getBoardPosts(view.board) : []
  const activePost =
    view.kind === 'post'
      ? currentBoardPosts.find((p) => p.id === view.postId) ?? null
      : null

  const showPromptBar =
    view.kind === 'main' ||
    view.kind === 'board' ||
    view.kind === 'post' ||
    view.kind === 'pds'

  return (
    <div className="w95-pcc-dos-shell">
      {/* Classic DOS 이야기 top ANSI bar */}
      <div className="w95-pcc-dos-topbar">
        <span className="w95-pcc-dos-topbar__brand">이야기 7.3</span>
        <div className="w95-pcc-dos-topbar__group">
          {PC_COMM_SERVICES.map((svc) => (
            <button
              key={svc.id}
              type="button"
              className={`w95-pcc-dos-key ${svc.id === serviceId ? 'w95-pcc-dos-key--active' : ''}`}
              onClick={() => startDialSequence(svc.id, modemSoundOn)}
            >
              {svc.name.split(' ')[0]}({svc.dialNumber})
            </button>
          ))}
        </div>
        <div className="w95-pcc-dos-topbar__group w95-pcc-dos-topbar__group--right">
          <button
            type="button"
            className="w95-pcc-dos-key"
            onClick={() => setModemSoundOn((v) => !v)}
          >
            {modemSoundOn ? '음:ON' : '음:OFF'}
          </button>
          <button
            type="button"
            className="w95-pcc-dos-key w95-pcc-dos-key--exit"
            onClick={handleExitToDos}
          >
            종료→DOS(X)
          </button>
        </div>
      </div>

      {/* Deep-blue #000080 ANSI terminal */}
      <div className="w95-pcc-viewport">
        <div
          ref={screenRef}
          className="w95-pcc-screen"
          onClick={() => {
            if (showPromptBar) cmdInputRef.current?.focus()
          }}
        >
          {view.kind === 'dialing' && (
            <div className="w95-pcc-section">
              <div className="w95-pcc-header-bar">
                <span>
                  ★ {service.name} 전화접속 중 ({service.dialNumber}) ★
                </span>
                <span>33600 bps</span>
              </div>
              <div className="w95-pcc-dial-log">
                {dialLines.map((line, i) => (
                  <div
                    key={i}
                    className={`w95-pcc-line ${
                      line.startsWith('CONNECT')
                        ? 'w95-pcc-c-green'
                        : line.startsWith('ATDT')
                          ? 'w95-pcc-c-yellow'
                          : ''
                    }`}
                  >
                    {line}
                  </div>
                ))}
                <span className="w95-pcc-cursor">█</span>
              </div>
              <div className="w95-pcc-actions-inline">
                <button
                  type="button"
                  className="w95-pcc-ansi-btn w95-pcc-ansi-btn--highlight"
                  onClick={skipDialing}
                >
                  [ 건너뛰기 (Skip) ]
                </button>
                <button
                  type="button"
                  className="w95-pcc-ansi-btn"
                  onClick={handleExitToDos}
                >
                  [ 접속 취소 → DOS ]
                </button>
              </div>
            </div>
          )}

          {view.kind === 'login' && (
            <div className="w95-pcc-section">
              <pre className="w95-pcc-ascii w95-pcc-c-cyan">
                {service.bannerAscii.join('\n')}
              </pre>
              <div className="w95-pcc-line w95-pcc-c-yellow">{service.slogan}</div>
              <div className="w95-pcc-divider">
                ────────────────────────────────────────────────────────────────────
              </div>
              <form className="w95-pcc-login-form" onSubmit={handleLoginSubmit}>
                <div className="w95-pcc-login-row">
                  <label htmlFor="w95-pcc-uid" className="w95-pcc-c-white">
                    이용자 ID (손님은 Enter) :
                  </label>
                  <input
                    id="w95-pcc-uid"
                    type="text"
                    className="w95-pcc-ansi-input"
                    value={loginIdInput}
                    maxLength={16}
                    autoFocus
                    onChange={(e) => setLoginIdInput(e.target.value)}
                  />
                </div>
                <div className="w95-pcc-login-row">
                  <label htmlFor="w95-pcc-pw" className="w95-pcc-c-white">
                    비밀번호 (Password)     :
                  </label>
                  <input
                    id="w95-pcc-pw"
                    type="password"
                    className="w95-pcc-ansi-input"
                    value={loginPwInput}
                    maxLength={16}
                    onChange={(e) => setLoginPwInput(e.target.value)}
                  />
                </div>
                <div className="w95-pcc-actions-inline">
                  <button
                    type="submit"
                    className="w95-pcc-ansi-btn w95-pcc-ansi-btn--highlight"
                  >
                    [ 로그인 (Enter) ]
                  </button>
                  <button
                    type="button"
                    className="w95-pcc-ansi-btn"
                    onClick={() => {
                      setLoginIdInput('guest')
                      setUserId('guest')
                      playSound('chimes')
                      setView({ kind: 'main' })
                    }}
                  >
                    [ 손님(guest) 바로 접속 ]
                  </button>
                </div>
              </form>
            </div>
          )}

          {view.kind === 'main' && (
            <div className="w95-pcc-section">
              <div className="w95-pcc-header-bar">
                <span>▣ {service.name} 초기화면 (TOP)</span>
                <span>접속자: {userId}님 | 1997</span>
              </div>

              <div className="w95-pcc-welcome-box">
                <div className="w95-pcc-c-yellow">
                  ★ {userId}님, {service.name}에 오신 것을 환영합니다! (회선: {service.dialNumber}{' '}
                  / 33.6K)
                </div>
                <div className="w95-pcc-c-cyan">
                  항목을 클릭하거나 아래 입력창에 번호(1~6)를 입력해 주세요. (X 입력 시 DOS 복귀)
                </div>
              </div>

              <div className="w95-pcc-menu-grid">
                <button
                  type="button"
                  className="w95-pcc-menu-item"
                  onClick={() => setView({ kind: 'board', board: 'notice' })}
                >
                  <span className="w95-pcc-c-yellow">1.</span>{' '}
                  <span className="w95-pcc-c-white">공지사항 (NOTICE)</span>
                  <span className="w95-pcc-menu-desc">운영 공지 · 모뎀 안내</span>
                </button>

                <button
                  type="button"
                  className="w95-pcc-menu-item"
                  onClick={() => setView({ kind: 'board', board: 'free' })}
                >
                  <span className="w95-pcc-c-yellow">2.</span>{' '}
                  <span className="w95-pcc-c-white">자유게시판 (FREE)</span>
                  <span className="w95-pcc-menu-desc">회원 자유 토론 · 글쓰기</span>
                </button>

                <button
                  type="button"
                  className="w95-pcc-menu-item"
                  onClick={() => setView({ kind: 'board', board: 'story' })}
                >
                  <span className="w95-pcc-c-yellow">3.</span>{' '}
                  <span className="w95-pcc-c-white">유머 / 이야기 (STORY)</span>
                  <span className="w95-pcc-menu-desc">통신 연재소설 · 90s 유머</span>
                </button>

                <button
                  type="button"
                  className="w95-pcc-menu-item"
                  onClick={() => setView({ kind: 'pds' })}
                >
                  <span className="w95-pcc-c-yellow">4.</span>{' '}
                  <span className="w95-pcc-c-white">공개자료실 (PDS)</span>
                  <span className="w95-pcc-menu-desc">ZMODEM 파일 다운로드</span>
                </button>

                <button
                  type="button"
                  className="w95-pcc-menu-item"
                  onClick={() => setView({ kind: 'chat' })}
                >
                  <span className="w95-pcc-c-yellow">5.</span>{' '}
                  <span className="w95-pcc-c-white">동호회 채팅방 (CHAT)</span>
                  <span className="w95-pcc-menu-desc">실시간 대화실 (4명 접속)</span>
                </button>

                <button
                  type="button"
                  className="w95-pcc-menu-item"
                  onClick={() => setView({ kind: 'guestbook' })}
                >
                  <span className="w95-pcc-c-yellow">6.</span>{' '}
                  <span className="w95-pcc-c-white">방명록 / 안부 (GUEST)</span>
                  <span className="w95-pcc-menu-desc">한 줄 인사 남기기</span>
                </button>
              </div>

              <div className="w95-pcc-divider">
                ────────────────────────────────────────────────────────────────────
              </div>
              <div className="w95-pcc-line w95-pcc-c-silver">
                단축명령: [1~6] 선택  [GO FREE] 자유게시판  [GO PDS] 자료실  [X] DOS 복귀
              </div>
            </div>
          )}

          {view.kind === 'board' && (
            <div className="w95-pcc-section">
              <div className="w95-pcc-header-bar">
                <span>▣ {getBoardTitle(view.board)}</span>
                <span>총 {currentBoardPosts.length}건</span>
              </div>

              <div className="w95-pcc-table-head">
                <span className="w95-pcc-col-num">번호</span>
                <span className="w95-pcc-col-author">작성자</span>
                <span className="w95-pcc-col-date">날짜</span>
                <span className="w95-pcc-col-views">조회</span>
                <span className="w95-pcc-col-title">제 목</span>
              </div>

              <div className="w95-pcc-post-list">
                {currentBoardPosts.map((post, idx) => (
                  <button
                    key={post.id}
                    type="button"
                    className="w95-pcc-post-row"
                    onClick={() =>
                      setView({ kind: 'post', board: view.board, postId: post.id })
                    }
                  >
                    <span className="w95-pcc-col-num w95-pcc-c-yellow">{idx + 1}</span>
                    <span className="w95-pcc-col-author w95-pcc-c-cyan">{post.author}</span>
                    <span className="w95-pcc-col-date">{post.date}</span>
                    <span className="w95-pcc-col-views">{post.views}</span>
                    <span className="w95-pcc-col-title w95-pcc-c-white">{post.title}</span>
                  </button>
                ))}
              </div>

              <div className="w95-pcc-actions-inline">
                <button
                  type="button"
                  className="w95-pcc-ansi-btn w95-pcc-ansi-btn--highlight"
                  onClick={() => {
                    setWriteTitle('')
                    setWriteBody('')
                    setView({ kind: 'write', board: view.board })
                  }}
                >
                  [ W. 새 글 쓰기 ]
                </button>
                <button
                  type="button"
                  className="w95-pcc-ansi-btn"
                  onClick={() => setView({ kind: 'main' })}
                >
                  [ T. 초기 화면 ]
                </button>
              </div>
            </div>
          )}

          {view.kind === 'post' && activePost && (
            <div className="w95-pcc-section">
              <div className="w95-pcc-header-bar">
                <span>▣ {getBoardTitle(view.board)}</span>
                <span>#{activePost.id}</span>
              </div>

              <div className="w95-pcc-post-meta">
                <div>
                  <span className="w95-pcc-c-cyan">제 목 : </span>
                  <span className="w95-pcc-c-yellow">{activePost.title}</span>
                </div>
                <div>
                  <span className="w95-pcc-c-cyan">글쓴이: </span>
                  <span className="w95-pcc-c-white">{activePost.author}</span>
                  {'   '}
                  <span className="w95-pcc-c-cyan">날짜: </span>
                  <span>{activePost.date}</span>
                  {'   '}
                  <span className="w95-pcc-c-cyan">조회: </span>
                  <span>{activePost.views}</span>
                </div>
              </div>

              <div className="w95-pcc-divider">
                ────────────────────────────────────────────────────────────────────
              </div>

              <pre className="w95-pcc-post-body">{activePost.body}</pre>

              <div className="w95-pcc-divider">
                ────────────────────────────────────────────────────────────────────
              </div>

              <div className="w95-pcc-actions-inline">
                <button
                  type="button"
                  className="w95-pcc-ansi-btn"
                  onClick={() => setView({ kind: 'board', board: view.board })}
                >
                  [ P. 목록 ]
                </button>
                <button
                  type="button"
                  className="w95-pcc-ansi-btn"
                  onClick={() => executeCommand('B')}
                >
                  [ B. 이전글 ]
                </button>
                <button
                  type="button"
                  className="w95-pcc-ansi-btn"
                  onClick={() => executeCommand('N')}
                >
                  [ N. 다음글 ]
                </button>
                <button
                  type="button"
                  className="w95-pcc-ansi-btn"
                  onClick={() => setView({ kind: 'main' })}
                >
                  [ T. 초기화면 ]
                </button>
              </div>
            </div>
          )}

          {view.kind === 'write' && (
            <div className="w95-pcc-section">
              <div className="w95-pcc-header-bar">
                <span>▣ {getBoardTitle(view.board)} — 새 글 쓰기</span>
                <span>{userId}</span>
              </div>

              <form
                className="w95-pcc-write-form"
                onSubmit={(e) => handleCreatePost(e, view.board)}
              >
                <div className="w95-pcc-login-row">
                  <label htmlFor="w95-pcc-wt" className="w95-pcc-c-cyan">
                    제목:
                  </label>
                  <input
                    id="w95-pcc-wt"
                    type="text"
                    className="w95-pcc-ansi-input w95-pcc-ansi-input--wide"
                    value={writeTitle}
                    autoFocus
                    maxLength={80}
                    placeholder="제목을 입력하세요"
                    onChange={(e) => setWriteTitle(e.target.value)}
                  />
                </div>
                <textarea
                  className="w95-pcc-ansi-textarea"
                  rows={7}
                  value={writeBody}
                  placeholder="내용을 입력하세요..."
                  onChange={(e) => setWriteBody(e.target.value)}
                />
                <div className="w95-pcc-actions-inline">
                  <button
                    type="submit"
                    className="w95-pcc-ansi-btn w95-pcc-ansi-btn--highlight"
                  >
                    [ 등록 (Save) ]
                  </button>
                  <button
                    type="button"
                    className="w95-pcc-ansi-btn"
                    onClick={() => setView({ kind: 'board', board: view.board })}
                  >
                    [ 취소 ]
                  </button>
                </div>
              </form>
            </div>
          )}

          {view.kind === 'pds' && (
            <div className="w95-pcc-section">
              <div className="w95-pcc-header-bar">
                <span>▣ 4. 공개자료실 (PDS - ZMODEM)</span>
                <span>C:\My Documents</span>
              </div>
              <div className="w95-pcc-line w95-pcc-c-cyan">
                다운로드할 파일을 클릭하거나 번호(1~4)를 입력하세요. C:\My Documents에 저장됩니다.
              </div>

              <div className="w95-pcc-post-list">
                {PDS_FILES.map((file) => (
                  <button
                    key={file.id}
                    type="button"
                    className="w95-pcc-pds-row"
                    onClick={() => handleStartDownload(file)}
                  >
                    <div className="w95-pcc-pds-top">
                      <span className="w95-pcc-c-yellow">{file.id}.</span>{' '}
                      <span className="w95-pcc-c-white">{file.fileName}</span>{' '}
                      <span className="w95-pcc-c-green">({file.sizeLabel})</span>{' '}
                      <span className="w95-pcc-c-silver">
                        [{file.uploader} · {file.date} · ↓{file.downloads}]
                      </span>
                    </div>
                    <div className="w95-pcc-pds-desc">{file.desc}</div>
                  </button>
                ))}
              </div>

              {downloadState && (
                <div className="w95-pcc-zmodem-box">
                  <div className="w95-pcc-c-yellow">
                    ZMODEM RECEIVE: {downloadState.file.fileName} ({downloadState.file.sizeLabel})
                  </div>
                  <div className="w95-pcc-c-green">
                    [
                    {'█'.repeat(Math.round(downloadState.progress / 5))}
                    {'░'.repeat(20 - Math.round(downloadState.progress / 5))}
                    ] {downloadState.progress}%{' '}
                    {downloadState.progress < 100 ? '3.4 KB/s' : '전송 완료!'}
                  </div>
                  {downloadState.progress >= 100 && (
                    <div className="w95-pcc-actions-inline">
                      <span className="w95-pcc-c-cyan">
                        C:\My Documents에 저장되었습니다.
                      </span>
                      {downloadState.doneNodeId && openFsNode && (
                        <button
                          type="button"
                          className="w95-pcc-ansi-btn w95-pcc-ansi-btn--highlight"
                          onClick={() => openFsNode(downloadState.doneNodeId!)}
                        >
                          [ 메모장으로 열기 ]
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="w95-pcc-actions-inline">
                <button
                  type="button"
                  className="w95-pcc-ansi-btn"
                  onClick={() => setView({ kind: 'main' })}
                >
                  [ T. 초기화면 ]
                </button>
              </div>
            </div>
          )}

          {view.kind === 'chat' && (
            <div className="w95-pcc-section w95-pcc-section--chat">
              <div className="w95-pcc-header-bar">
                <span>▣ 5. 동호회 채팅방 [윈도우95/컴퓨터 사랑방]</span>
                <span>접속 4명</span>
              </div>

              <div className="w95-pcc-chat-log">
                {chatLines.map((line) => (
                  <div key={line.id} className="w95-pcc-chat-line">
                    <span className="w95-pcc-c-silver">[{line.time}] </span>
                    {line.system ? (
                      <span className="w95-pcc-c-green">{line.text}</span>
                    ) : (
                      <>
                        <span
                          className={
                            line.author === userId ? 'w95-pcc-c-yellow' : 'w95-pcc-c-cyan'
                          }
                        >
                          &lt;{line.author}&gt;{' '}
                        </span>
                        <span className="w95-pcc-c-white">{line.text}</span>
                      </>
                    )}
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              <form className="w95-pcc-chat-form" onSubmit={handleSendChat}>
                <span className="w95-pcc-c-yellow">{userId}&gt;</span>
                <input
                  type="text"
                  className="w95-pcc-prompt-input"
                  value={chatInput}
                  autoFocus
                  placeholder="메시지 입력 (/who 접속자, /x 나가기)"
                  onChange={(e) => setChatInput(e.target.value)}
                />
                <button type="submit" className="w95-pcc-ansi-btn">
                  [전송]
                </button>
                <button
                  type="button"
                  className="w95-pcc-ansi-btn"
                  onClick={() => setView({ kind: 'main' })}
                >
                  [나가기]
                </button>
              </form>
            </div>
          )}

          {view.kind === 'guestbook' && (
            <div className="w95-pcc-section">
              <div className="w95-pcc-header-bar">
                <span>▣ 6. 방명록 / 한 줄 안부</span>
                <span>{guestbook.length}</span>
              </div>

              <form className="w95-pcc-guest-form" onSubmit={handleAddGuestbook}>
                <span className="w95-pcc-c-yellow">{userId}:</span>
                <input
                  type="text"
                  className="w95-pcc-ansi-input w95-pcc-ansi-input--wide"
                  value={guestInput}
                  autoFocus
                  maxLength={90}
                  placeholder="한 줄 인사말을 남겨보세요 ^^"
                  onChange={(e) => setGuestInput(e.target.value)}
                />
                <button
                  type="submit"
                  className="w95-pcc-ansi-btn w95-pcc-ansi-btn--highlight"
                >
                  [ 등록 ]
                </button>
              </form>

              <div className="w95-pcc-divider">
                ────────────────────────────────────────────────────────────────────
              </div>

              <div className="w95-pcc-guest-list">
                {guestbook.map((item) => (
                  <div key={item.id} className="w95-pcc-line">
                    <span className="w95-pcc-c-silver">[{item.date}] </span>
                    <span className="w95-pcc-c-cyan">{item.author}</span>
                    <span className="w95-pcc-c-white"> : {item.message}</span>
                  </div>
                ))}
              </div>

              <div className="w95-pcc-actions-inline">
                <button
                  type="button"
                  className="w95-pcc-ansi-btn"
                  onClick={() => setView({ kind: 'main' })}
                >
                  [ T. 초기화면 ]
                </button>
              </div>
            </div>
          )}

          {cmdNotice && <div className="w95-pcc-notice">※ {cmdNotice}</div>}
        </div>

        {showPromptBar && (
          <form className="w95-pcc-prompt-bar" onSubmit={handleCmdSubmit}>
            <span className="w95-pcc-c-yellow">
              선택(번호, T:초기, P:이전, W:쓰기, X:DOS복귀) &gt;&gt;
            </span>
            <input
              ref={cmdInputRef}
              type="text"
              className="w95-pcc-prompt-input"
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              spellCheck={false}
              autoComplete="off"
            />
          </form>
        )}
      </div>

      {/* Classic DOS 이야기 ANSI bottom status line */}
      <div className="w95-pcc-dos-status">
        <span className="w95-pcc-dos-status__led">
          <span
            className={`w95-pcc-led ${
              isOnline ? 'w95-pcc-led--on' : 'w95-pcc-led--dial'
            }`}
          />
          {isOnline ? 'ONLINE' : 'DIALING'}
        </span>
        <span>33600bps V.34</span>
        <span>VT100/KS완성형</span>
        <span>ID:{userId}</span>
        <span className="w95-pcc-dos-status__time">{formatDuration(connectedSec)}</span>
      </div>
    </div>
  )
}
