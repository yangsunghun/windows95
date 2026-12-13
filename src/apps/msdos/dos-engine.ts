import { FS_FOLDER_ID, formatPathLabel, kindFromFileName, type FsNode } from '../../fs'
import type { FsContextValue } from '../../fs/fs-context'
import type { Locale } from '../../i18n/types'
import { getServiceById, resolvePcCommCommand, type PcCommServiceId } from '../pc-comm/bbs-data'
import type { OpenAppFn } from '../types'

export const DOS_PALETTE: Record<string, string> = {
  '0': '#000000',
  '1': '#000080',
  '2': '#008000',
  '3': '#008080',
  '4': '#800000',
  '5': '#800080',
  '6': '#808000',
  '7': '#c0c0c0',
  '8': '#808080',
  '9': '#0000ff',
  a: '#00ff00',
  b: '#00ffff',
  c: '#ff0000',
  d: '#ff00ff',
  e: '#ffff00',
  f: '#ffffff',
}

export type DosColorTheme = {
  bg: string
  fg: string
}

export const DEFAULT_DOS_COLORS: DosColorTheme = {
  bg: DOS_PALETTE['0'],
  fg: DOS_PALETTE['7'],
}

export const DOS_COMMANDS = [
  'dir',
  'cd',
  'chdir',
  'md',
  'mkdir',
  'rd',
  'rmdir',
  'type',
  'del',
  'erase',
  'ren',
  'rename',
  'copy',
  'tree',
  'cls',
  'ver',
  'date',
  'time',
  'echo',
  'help',
  'color',
  'exit',
  'notepad',
  'wordpad',
  'mspaint',
  'paint',
  'calc',
  'winmine',
  'sol',
  'explorer',
  'control',
  'hitel',
  'chollian',
  'nownuri',
  'iyagi',
  'bbs',
] as const

export type DosExecContext = {
  cwdId: string
  fs: FsContextValue
  locale: Locale
  openApp: OpenAppFn
  close: () => void
}

export type DosExecResult = {
  output: string[]
  nextCwdId?: string
  clearScreen?: boolean
  nextColors?: DosColorTheme
  enterPcComm?: PcCommServiceId
}

/** Tokenize a DOS command line, respecting double-quoted arguments. */
export function tokenizeCommand(raw: string): string[] {
  const tokens: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    if (ch === '"') {
      inQuotes = !inQuotes
      continue
    }
    if (!inQuotes && /\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current)
        current = ''
      }
      continue
    }
    current += ch
  }
  if (current.length > 0) tokens.push(current)
  return tokens
}

function findChildByName(
  parentId: string,
  name: string,
  nodes: Record<string, FsNode>,
): FsNode | undefined {
  const lower = name.toLowerCase()
  return Object.values(nodes).find(
    (n) => n.parentId === parentId && n.name.toLowerCase() === lower,
  )
}

export function resolvePathNode(
  cwdId: string,
  rawPath: string,
  nodes: Record<string, FsNode>,
): FsNode | undefined {
  const cleaned = rawPath.trim().replace(/^"(.*)"$/, '$1').replace(/\//g, '\\')
  if (!cleaned || cleaned === '.') return nodes[cwdId]

  let currentId = cwdId
  let rest = cleaned

  if (/^c:$/i.test(rest) || /^c:\\$/i.test(rest) || rest === '\\') {
    return nodes[FS_FOLDER_ID.C_DRIVE]
  }

  if (/^c:\\/i.test(rest)) {
    currentId = FS_FOLDER_ID.C_DRIVE
    rest = rest.slice(3)
  } else if (rest.startsWith('\\')) {
    currentId = FS_FOLDER_ID.C_DRIVE
    rest = rest.slice(1)
  }

  const parts = rest.split('\\').filter(Boolean)
  for (const part of parts) {
    if (part === '.') continue
    if (part === '..') {
      const curr = nodes[currentId]
      if (curr?.parentId && curr.id !== FS_FOLDER_ID.C_DRIVE) {
        currentId = curr.parentId
      }
      continue
    }
    const child = findChildByName(currentId, part, nodes)
    if (!child) return undefined
    currentId = child.id
  }

  return nodes[currentId]
}

function formatDosDate(ts: number): string {
  const d = new Date(ts)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const yy = String(d.getFullYear()).slice(-2)
  let hours = d.getHours()
  const suffix = hours >= 12 ? 'p' : 'a'
  hours = hours % 12 || 12
  const hh = String(hours).padStart(2, ' ')
  const min = String(d.getMinutes()).padStart(2, '0')
  return `${mm}-${dd}-${yy}  ${hh}:${min}${suffix}`
}

function formatNumber(n: number): string {
  return n.toLocaleString('en-US')
}

function buildDirListing(target: FsNode, fs: FsContextValue): string[] {
  const pathStr = formatPathLabel(target.id, fs.nodes)
  const children = fs.listChildren(target.id)
  const lines: string[] = [
    ' Volume in drive C is WIN95',
    ' Volume Serial Number is 1995-0824',
    ` Directory of ${pathStr}`,
    '',
  ]

  let fileCount = 0
  let dirCount = 0
  let totalBytes = 0

  if (target.id !== FS_FOLDER_ID.C_DRIVE) {
    lines.push(`${'.'.padEnd(24)} <DIR>           ${formatDosDate(target.createdAt)}`)
    lines.push(`${'..'.padEnd(24)} <DIR>           ${formatDosDate(target.createdAt)}`)
    dirCount += 2
  }

  for (const child of children) {
    const dateStr = formatDosDate(child.updatedAt)
    if (child.kind === 'folder') {
      dirCount++
      lines.push(`${child.name.padEnd(24)} <DIR>           ${dateStr}`)
    } else {
      fileCount++
      totalBytes += child.size
      const sizeStr = formatNumber(child.size).padStart(14, ' ')
      lines.push(`${child.name.padEnd(24)} ${sizeStr}  ${dateStr}`)
    }
  }

  lines.push(
    `${String(fileCount).padStart(15, ' ')} file(s) ${formatNumber(totalBytes).padStart(14, ' ')} bytes`,
  )
  lines.push(`${String(dirCount).padStart(15, ' ')} dir(s)     512,483,328 bytes free`)
  lines.push('')
  return lines
}

function buildTreeLines(
  folder: FsNode,
  fs: FsContextValue,
  prefix = '',
): string[] {
  const children = fs.listChildren(folder.id)
  const lines: string[] = []
  children.forEach((child, idx) => {
    const isLast = idx === children.length - 1
    const branch = isLast ? '└── ' : '├── '
    lines.push(`${prefix}${branch}${child.name}${child.kind === 'folder' ? '\\' : ''}`)
    if (child.kind === 'folder') {
      const nextPrefix = prefix + (isLast ? '    ' : '│   ')
      lines.push(...buildTreeLines(child, fs, nextPrefix))
    }
  })
  return lines
}

function buildHelpOutput(locale: Locale): string[] {
  if (locale === 'ko') {
    return [
      '사용 가능한 MS-DOS 명령어:',
      '  DIR [경로]         파일 및 하위 디렉터리 목록을 표시합니다.',
      '  CD [경로]          현재 디렉터리를 표시하거나 변경합니다.',
      '  MD / MKDIR <이름>  새 디렉터리를 만듭니다.',
      '  RD / RMDIR <이름>  디렉터리를 삭제(휴지통으로 이동)합니다.',
      '  TYPE <파일>        텍스트 파일의 내용을 표시합니다.',
      '  DEL <파일>         파일을 삭제(휴지통으로 이동)합니다.',
      '  REN <원본> <새이름> 파일 또는 디렉터리의 이름을 바꿉니다.',
      '  COPY <원본> <대상> 파일을 복사합니다.',
      '  TREE [경로]        디렉터리 구조를 트리로 표시합니다.',
      '  ECHO <내용> [>파일] 문자열을 출력하거나 파일에 저장합니다.',
      '  CLS                화면을 지웁니다.',
      '  VER                Windows 95 버전을 표시합니다.',
      '  DATE / TIME        현재 날짜 또는 시간을 표시합니다.',
      '  COLOR [배경][글자] 콘솔 색상을 변경합니다. (예: COLOR 0A, COLOR 1F)',
      '  EXIT               MS-DOS 프롬프트를 끝냅니다.',
      '',
      '프로그램 실행:',
      '  NOTEPAD [파일], WORDPAD [파일], MSPAINT [파일], CALC, WINMINE, SOL, EXPLORER, CONTROL',
      '',
      'PC통신 접속 (이야기 7.3):',
      '  HITEL (01410), CHOLLIAN (01420), NOWNURI (01440), IYAGI, BBS, ATDT 01410',
      '',
    ]
  }

  return [
    'Available MS-DOS commands:',
    '  DIR [path]          Displays a list of files and subdirectories.',
    '  CD [path]           Displays or changes the current directory.',
    '  MD / MKDIR <name>   Creates a directory.',
    '  RD / RMDIR <name>   Removes a directory (moves to Recycle Bin).',
    '  TYPE <file>         Displays the contents of a text file.',
    '  DEL <file>          Deletes a file (moves to Recycle Bin).',
    '  REN <old> <new>     Renames a file or directory.',
    '  COPY <src> <dst>    Copies a file to a new name.',
    '  TREE [path]         Graphically displays the folder structure.',
    '  ECHO <text> [>file] Displays messages or writes to a file.',
    '  CLS                 Clears the screen.',
    '  VER                 Displays the Windows 95 version.',
    '  DATE / TIME         Displays the current date or time.',
    '  COLOR [bg][fg]      Sets console colors (e.g. COLOR 0A, COLOR 1F).',
    '  EXIT                Quits the MS-DOS Prompt.',
    '',
    'Launch Windows apps:',
    '  NOTEPAD [file], WORDPAD [file], MSPAINT [file], CALC, WINMINE, SOL, EXPLORER, CONTROL',
    '',
    'Korean PC통신 (BBS):',
    '  HITEL (01410), CHOLLIAN (01420), NOWNURI (01440), IYAGI, BBS, ATDT 01410',
    '',
  ]
}

export function executeDosCommand(rawLine: string, ctx: DosExecContext): DosExecResult {
  const { cwdId, fs, locale, openApp, close } = ctx
  const trimmed = rawLine.trim()
  if (!trimmed) return { output: [] }

  // Handle `echo ... > filename` redirection
  const echoRedirectMatch = /^echo\s+([\s\S]*?)\s*>\s*(.+)$/i.exec(trimmed)
  if (echoRedirectMatch) {
    const textContent = echoRedirectMatch[1]
    const rawTarget = echoRedirectMatch[2].trim().replace(/^"(.*)"$/, '$1')
    if (!rawTarget) {
      return { output: [locale === 'ko' ? '파일 이름이 잘못되었습니다.' : 'Invalid file name.', ''] }
    }
    const existing = resolvePathNode(cwdId, rawTarget, fs.nodes)
    if (existing && existing.kind !== 'folder') {
      fs.updateContent(existing.id, textContent)
    } else if (existing && existing.kind === 'folder') {
      return {
        output: [
          locale === 'ko' ? '액세스가 거부되었습니다 - 디렉터리입니다.' : 'Access denied - target is a directory.',
          '',
        ],
      }
    } else {
      fs.createFile({
        parentId: cwdId,
        name: rawTarget,
        kind: kindFromFileName(rawTarget),
        content: textContent,
      })
    }
    return { output: [] }
  }

  const tokens = tokenizeCommand(trimmed)
  const cmd = tokens[0].toLowerCase()
  const args = tokens.slice(1)

  if (cmd === 'cls') {
    return { output: [], clearScreen: true }
  }

  if (cmd === 'exit') {
    close()
    return { output: [] }
  }

  if (cmd === 'ver') {
    return { output: ['', 'Windows 95. [Version 4.00.950]', ''] }
  }

  if (cmd === 'date') {
    const now = new Date()
    const formatted = now.toLocaleDateString(locale === 'ko' ? 'ko-KR' : 'en-US', {
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    return {
      output: [
        locale === 'ko' ? `현재 날짜: ${formatted}` : `Current date is ${formatted}`,
        '',
      ],
    }
  }

  if (cmd === 'time') {
    const now = new Date()
    const formatted = now.toLocaleTimeString(locale === 'ko' ? 'ko-KR' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    return {
      output: [
        locale === 'ko' ? `현재 시간: ${formatted}` : `Current time is ${formatted}`,
        '',
      ],
    }
  }

  if (cmd === 'echo') {
    const text = trimmed.replace(/^echo\s*/i, '')
    return { output: [text || (locale === 'ko' ? 'ECHO가 켜져 있습니다.' : 'ECHO is on.')] }
  }

  if (cmd === 'help' || cmd === '?') {
    return { output: buildHelpOutput(locale) }
  }

  if (cmd === 'color') {
    const attr = args[0]?.toLowerCase()
    if (!attr) {
      return { output: [], nextColors: DEFAULT_DOS_COLORS }
    }
    if (!/^[0-9a-f]{2}$/.test(attr) || attr[0] === attr[1]) {
      return {
        output: [
          locale === 'ko'
            ? '사용법: COLOR [배경][전경] (16진수 0-F, 예: COLOR 0A, COLOR 1F)'
            : 'Usage: COLOR [bg][fg] (hex 0-F, e.g. COLOR 0A, COLOR 1F)',
          '',
        ],
      }
    }
    return {
      output: [],
      nextColors: { bg: DOS_PALETTE[attr[0]], fg: DOS_PALETTE[attr[1]] },
    }
  }

  if (cmd === 'dir') {
    const targetPath = args[0]
    const target = targetPath
      ? resolvePathNode(cwdId, targetPath, fs.nodes)
      : fs.nodes[cwdId]
    if (!target) {
      return {
        output: [locale === 'ko' ? '파일을 찾을 수 없습니다.' : 'File not found.', ''],
      }
    }
    if (target.kind !== 'folder') {
      return {
        output: [
          `${target.name.padEnd(24)} ${formatNumber(target.size).padStart(14, ' ')}  ${formatDosDate(target.updatedAt)}`,
          '',
        ],
      }
    }
    return { output: buildDirListing(target, fs) }
  }

  if (cmd === 'cd' || cmd === 'chdir') {
    const targetPath = trimmed.replace(/^(cd|chdir)\s*/i, '').trim()
    if (!targetPath) {
      return { output: [formatPathLabel(cwdId, fs.nodes), ''] }
    }
    const target = resolvePathNode(cwdId, targetPath, fs.nodes)
    if (!target || target.kind !== 'folder') {
      return {
        output: [locale === 'ko' ? '지정된 경로를 찾을 수 없습니다.' : 'Invalid directory', ''],
      }
    }
    return { output: [], nextCwdId: target.id }
  }

  if (cmd === 'md' || cmd === 'mkdir') {
    const folderName = args.join(' ').trim()
    if (!folderName) {
      return {
        output: [locale === 'ko' ? '필수 매개 변수가 없습니다.' : 'Required parameter missing', ''],
      }
    }
    const created = fs.createFolder(cwdId, folderName)
    if (!created) {
      return {
        output: [locale === 'ko' ? '디렉터리를 만들 수 없습니다.' : 'Unable to create directory', ''],
      }
    }
    return { output: [] }
  }

  if (cmd === 'rd' || cmd === 'rmdir') {
    const targetPath = args.join(' ').trim()
    if (!targetPath) {
      return {
        output: [locale === 'ko' ? '필수 매개 변수가 없습니다.' : 'Required parameter missing', ''],
      }
    }
    const target = resolvePathNode(cwdId, targetPath, fs.nodes)
    if (!target || target.kind !== 'folder') {
      return {
        output: [locale === 'ko' ? '지정된 경로를 찾을 수 없습니다.' : 'Invalid directory', ''],
      }
    }
    if (
      target.id === FS_FOLDER_ID.C_DRIVE ||
      target.id === FS_FOLDER_ID.WINDOWS ||
      target.id === FS_FOLDER_ID.DESKTOP ||
      target.id === FS_FOLDER_ID.MY_DOCUMENTS
    ) {
      return {
        output: [
          locale === 'ko' ? '시스템 디렉터리는 삭제할 수 없습니다.' : 'Access denied - system directory.',
          '',
        ],
      }
    }
    fs.moveToTrash(target.id)
    const nextCwdId = target.id === cwdId ? FS_FOLDER_ID.C_DRIVE : undefined
    return { output: [], nextCwdId }
  }

  if (cmd === 'type') {
    const targetPath = args.join(' ').trim()
    if (!targetPath) {
      return {
        output: [locale === 'ko' ? '필수 매개 변수가 없습니다.' : 'Required parameter missing', ''],
      }
    }
    const target = resolvePathNode(cwdId, targetPath, fs.nodes)
    if (!target) {
      return {
        output: [locale === 'ko' ? '파일을 찾을 수 없습니다.' : 'File not found', ''],
      }
    }
    if (target.kind === 'folder') {
      return {
        output: [locale === 'ko' ? '액세스가 거부되었습니다.' : 'Access denied', ''],
      }
    }
    if (target.kind === 'image') {
      return {
        output: [
          locale === 'ko'
            ? `[바이너리 이미지 데이터: ${target.name} (${formatNumber(target.size)} 바이트)]`
            : `[Binary image data: ${target.name} (${formatNumber(target.size)} bytes)]`,
          '',
        ],
      }
    }
    const text =
      target.kind === 'rtf-html'
        ? target.content.replace(/<[^>]+>/g, '')
        : target.content
    return { output: [...text.split(/\r?\n/), ''] }
  }

  if (cmd === 'del' || cmd === 'erase') {
    const targetPath = args.join(' ').trim()
    if (!targetPath) {
      return {
        output: [locale === 'ko' ? '필수 매개 변수가 없습니다.' : 'Required parameter missing', ''],
      }
    }
    const target = resolvePathNode(cwdId, targetPath, fs.nodes)
    if (!target || target.kind === 'folder') {
      return {
        output: [locale === 'ko' ? '파일을 찾을 수 없습니다.' : 'File not found', ''],
      }
    }
    fs.moveToTrash(target.id)
    return { output: [] }
  }

  if (cmd === 'ren' || cmd === 'rename') {
    if (args.length < 2) {
      return {
        output: [locale === 'ko' ? '필수 매개 변수가 없습니다.' : 'Required parameter missing', ''],
      }
    }
    const target = resolvePathNode(cwdId, args[0], fs.nodes)
    if (!target) {
      return {
        output: [locale === 'ko' ? '파일을 찾을 수 없습니다.' : 'File not found', ''],
      }
    }
    const ok = fs.renameNode(target.id, args[1])
    if (!ok) {
      return {
        output: [locale === 'ko' ? '이름을 바꿀 수 없습니다.' : 'Unable to rename file', ''],
      }
    }
    return { output: [] }
  }

  if (cmd === 'copy') {
    if (args.length < 2) {
      return {
        output: [locale === 'ko' ? '필수 매개 변수가 없습니다.' : 'Required parameter missing', ''],
      }
    }
    const src = resolvePathNode(cwdId, args[0], fs.nodes)
    if (!src || src.kind === 'folder') {
      return {
        output: [locale === 'ko' ? '파일을 찾을 수 없습니다.' : 'File not found', ''],
      }
    }
    const dstExisting = resolvePathNode(cwdId, args[1], fs.nodes)
    if (dstExisting && dstExisting.kind === 'folder') {
      fs.createFile({
        parentId: dstExisting.id,
        name: src.name,
        kind: src.kind,
        content: src.content,
      })
    } else {
      fs.createFile({
        parentId: cwdId,
        name: args[1],
        kind: src.kind,
        content: src.content,
      })
    }
    return {
      output: [locale === 'ko' ? '        1개 파일이 복사되었습니다.' : '        1 file(s) copied.', ''],
    }
  }

  if (cmd === 'tree') {
    const targetPath = args[0]
    const target = targetPath
      ? resolvePathNode(cwdId, targetPath, fs.nodes)
      : fs.nodes[cwdId]
    if (!target || target.kind !== 'folder') {
      return {
        output: [locale === 'ko' ? '지정된 경로를 찾을 수 없습니다.' : 'Invalid path', ''],
      }
    }
    const rootLabel = formatPathLabel(target.id, fs.nodes)
    const tree = buildTreeLines(target, fs)
    return {
      output: [
        rootLabel,
        ...(tree.length > 0
          ? tree
          : [locale === 'ko' ? '하위 파일/폴더가 없습니다.' : 'No subdirectories or files exist']),
        '',
      ],
    }
  }

  // Windows app launchers
  if (cmd === 'notepad' || cmd === 'notepad.exe') {
    const fileArg = args.join(' ').trim()
    if (fileArg) {
      const target = resolvePathNode(cwdId, fileArg, fs.nodes)
      if (target && target.kind !== 'folder') {
        openApp('notepad', { fileId: target.id })
        return { output: [] }
      }
      const created = fs.createFile({
        parentId: cwdId,
        name: fileArg,
        kind: 'text',
        content: '',
      })
      if (created) {
        openApp('notepad', { fileId: created.id })
        return { output: [] }
      }
    }
    openApp('notepad')
    return { output: [] }
  }

  if (cmd === 'wordpad' || cmd === 'wordpad.exe' || cmd === 'write') {
    const fileArg = args.join(' ').trim()
    const target = fileArg ? resolvePathNode(cwdId, fileArg, fs.nodes) : undefined
    openApp('wordpad', target && target.kind !== 'folder' ? { fileId: target.id } : undefined)
    return { output: [] }
  }

  if (cmd === 'mspaint' || cmd === 'mspaint.exe' || cmd === 'paint' || cmd === 'pbrush') {
    const fileArg = args.join(' ').trim()
    const target = fileArg ? resolvePathNode(cwdId, fileArg, fs.nodes) : undefined
    openApp('paint', target && target.kind === 'image' ? { fileId: target.id } : undefined)
    return { output: [] }
  }

  if (cmd === 'calc' || cmd === 'calc.exe') {
    openApp('calculator')
    return { output: [] }
  }

  if (cmd === 'winmine' || cmd === 'winmine.exe') {
    openApp('minesweeper')
    return { output: [] }
  }

  if (cmd === 'sol' || cmd === 'sol.exe' || cmd === 'solitaire') {
    openApp('solitaire')
    return { output: [] }
  }

  if (cmd === 'iexplore' || cmd === 'iexplore.exe' || cmd === 'ie') {
    openApp('internet-explorer')
    return { output: [] }
  }

  const pcCommService = resolvePcCommCommand(cmd, args)
  if (pcCommService) {
    const svc = getServiceById(pcCommService)
    return {
      output: [`이야기 7.3 PC통신 실행: ${svc.name} (${svc.dialNumber})...`],
      enterPcComm: pcCommService,
    }
  }

  if (cmd === 'explorer' || cmd === 'explorer.exe') {
    openApp('computer', { folderId: cwdId })
    return { output: [] }
  }

  if (cmd === 'control' || cmd === 'control.exe') {
    openApp('control-panel')
    return { output: [] }
  }

  return {
    output: [
      locale === 'ko'
        ? `잘못된 명령어 또는 파일 이름입니다 - "${tokens[0]}"`
        : `Bad command or file name - "${tokens[0]}"`,
      '',
    ],
  }
}

/** Tab completion for DOS commands and current-directory entries. */
export function autocompleteDosInput(
  input: string,
  cwdId: string,
  fs: FsContextValue,
): string {
  const leadingSpace = input.match(/^\s*/)?.[0] ?? ''
  const trimmed = input.trimStart()
  if (!trimmed) return input

  const lastSpaceIdx = trimmed.lastIndexOf(' ')
  if (lastSpaceIdx === -1) {
    const prefix = trimmed.toLowerCase()
    const match = DOS_COMMANDS.find((c) => c.startsWith(prefix))
    return match ? `${leadingSpace}${match} ` : input
  }

  const head = trimmed.slice(0, lastSpaceIdx + 1)
  const rawArg = trimmed.slice(lastSpaceIdx + 1).replace(/^"/, '')
  const lowerArg = rawArg.toLowerCase()
  const children = fs.listChildren(cwdId)
  const match = children.find((n) => n.name.toLowerCase().startsWith(lowerArg))
  if (!match) return input

  const formatted = match.name.includes(' ') ? `"${match.name}"` : match.name
  return `${leadingSpace}${head}${formatted}`
}
