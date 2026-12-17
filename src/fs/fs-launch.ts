import { APPS_BY_ID, isAppId, type AppId } from '../apps/registry'
import type { FsNode } from './types'
import { kindFromFileName } from './fs-operations'

export type ShortcutPayload = {
  iconSrc: string
  targetAppId?: string
  folderId?: string
  special?: 'floppy'
}

export function encodeShortcutContent(payload: ShortcutPayload): string {
  return JSON.stringify(payload)
}

export function parseShortcutContent(content: string): ShortcutPayload | null {
  try {
    const parsed = JSON.parse(content) as Partial<ShortcutPayload>
    if (!parsed || typeof parsed !== 'object' || typeof parsed.iconSrc !== 'string') {
      return null
    }
    return {
      iconSrc: parsed.iconSrc,
      targetAppId: typeof parsed.targetAppId === 'string' ? parsed.targetAppId : undefined,
      folderId: typeof parsed.folderId === 'string' ? parsed.folderId : undefined,
      special: parsed.special === 'floppy' ? 'floppy' : undefined,
    }
  } catch {
    return null
  }
}

export function formatShortcutName(label: string, locale: 'en' | 'ko'): string {
  return locale === 'ko' ? `${label}의 바로 가기` : `Shortcut to ${label}`
}

export function appIdForFsNode(node: FsNode): AppId | null {
  if (node.kind === 'folder' || node.kind === 'shortcut') return null
  switch (node.kind) {
    case 'text':
      return 'notepad'
    case 'rtf-html':
      return 'wordpad'
    case 'image':
      return 'paint'
    default:
      return null
  }
}

export function appIdForFileName(fileName: string): AppId {
  const kind = kindFromFileName(fileName)
  if (kind === 'image') return 'paint'
  if (kind === 'rtf-html') return 'wordpad'
  return 'notepad'
}

export function isLaunchableAppId(appId: string): appId is AppId {
  return isAppId(appId) && Boolean(APPS_BY_ID[appId as AppId])
}

export function iconSrcForFsNode(node: FsNode): string {
  if (node.kind === 'folder') return '/icons/folder.png'
  if (node.kind === 'shortcut') {
    return parseShortcutContent(node.content)?.iconSrc ?? '/icons/computer.png'
  }
  switch (node.kind) {
    case 'image':
      return '/icons/paint.png'
    case 'rtf-html':
      return '/icons/wordpad.png'
    default:
      return '/icons/notepad.png'
  }
}