import type { TranslationKey } from '../i18n/translations'
import type { FsNode } from './types'

export function formatFsSize(bytes: number, locale: 'en' | 'ko'): string {
  if (bytes < 1024) {
    return locale === 'ko' ? `${bytes}바이트` : `${bytes} bytes`
  }
  const kb = Math.max(1, Math.ceil(bytes / 1024))
  return `${kb}KB`
}

export function formatFsModified(ts: number, locale: 'en' | 'ko'): string {
  const d = new Date(ts)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return locale === 'ko'
    ? `${y}-${m}-${day} ${hh}:${mm}`
    : `${m}/${day}/${String(y).slice(-2)} ${hh}:${mm}`
}

export function fsNodeTypeKey(node: FsNode): TranslationKey {
  if (node.kind === 'folder') return 'explorer.type.folder'
  if (node.kind === 'shortcut') return 'explorer.type.shortcut'
  if (node.kind === 'image') return 'explorer.type.bitmap'
  if (node.kind === 'rtf-html') return 'explorer.type.document'
  return 'explorer.type.text'
}
