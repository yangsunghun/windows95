import { APPS_BY_ID, isAppId, type AppId } from '../apps/registry'
import type { FsNode } from './types'
import { kindFromFileName } from './fs-operations'

export function appIdForFsNode(node: FsNode): AppId | null {
  if (node.kind === 'folder') return null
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
  if (node.kind === 'folder') return '/icons/folder-documents.png'
  switch (node.kind) {
    case 'image':
      return '/icons/paint.svg'
    case 'rtf-html':
      return '/icons/wordpad.svg'
    default:
      return '/icons/notepad.png'
  }
}