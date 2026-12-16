import { formatPathLabel } from './fs-path'
import {
  FS_FOLDER_ID,
  type CreateFileInput,
  type FsNode,
  type FsNodeKind,
  type FsSearchHit,
} from './types'

function textByteSize(content: string): number {
  return new TextEncoder().encode(content).length
}

function siblingNames(nodes: Record<string, FsNode>, parentId: string, excludeId?: string): Set<string> {
  const names = new Set<string>()
  for (const node of Object.values(nodes)) {
    if (node.parentId !== parentId) continue
    if (excludeId && node.id === excludeId) continue
    names.add(node.name.toLowerCase())
  }
  return names
}

export function uniqueNameInFolder(
  nodes: Record<string, FsNode>,
  parentId: string,
  desiredName: string,
): string {
  const base = desiredName.trim() || 'New File'
  const lower = siblingNames(nodes, parentId)
  if (!lower.has(base.toLowerCase())) return base

  const dot = base.lastIndexOf('.')
  const stem = dot > 0 ? base.slice(0, dot) : base
  const ext = dot > 0 ? base.slice(dot) : ''

  let n = 2
  while (n < 10_000) {
    const candidate = `${stem} (${n})${ext}`
    if (!lower.has(candidate.toLowerCase())) return candidate
    n += 1
  }
  return `${stem}-${Date.now()}${ext}`
}

export function listChildren(nodes: Record<string, FsNode>, folderId: string): FsNode[] {
  return Object.values(nodes)
    .filter((node) => node.parentId === folderId)
    .sort((a, b) => {
      if (a.kind === 'folder' && b.kind !== 'folder') return -1
      if (a.kind !== 'folder' && b.kind === 'folder') return 1
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    })
}

export function readNode(nodes: Record<string, FsNode>, id: string): FsNode | undefined {
  return nodes[id]
}

export function createFolder(
  nodes: Record<string, FsNode>,
  parentId: string,
  name: string,
  id: string,
  now = Date.now(),
): { nodes: Record<string, FsNode>; node: FsNode } | { error: string } {
  const parent = nodes[parentId]
  if (!parent || parent.kind !== 'folder') return { error: 'parent-missing' }
  if (parentId === FS_FOLDER_ID.TRASH) return { error: 'trash-parent' }

  const finalName = uniqueNameInFolder(nodes, parentId, name || 'New Folder')
  const node: FsNode = {
    id,
    parentId,
    name: finalName,
    kind: 'folder',
    content: '',
    createdAt: now,
    updatedAt: now,
    size: 0,
  }
  return { nodes: { ...nodes, [id]: node }, node }
}

export function createFile(
  nodes: Record<string, FsNode>,
  input: CreateFileInput,
  id: string,
  now = Date.now(),
): { nodes: Record<string, FsNode>; node: FsNode } | { error: string } {
  const parent = nodes[input.parentId]
  if (!parent || parent.kind !== 'folder') return { error: 'parent-missing' }
  if (input.parentId === FS_FOLDER_ID.TRASH) return { error: 'trash-parent' }

  const content = input.content ?? ''
  const finalName = uniqueNameInFolder(nodes, input.parentId, input.name)
  const node: FsNode = {
    id,
    parentId: input.parentId,
    name: finalName,
    kind: input.kind,
    content,
    createdAt: now,
    updatedAt: now,
    size: textByteSize(content),
  }
  return { nodes: { ...nodes, [id]: node }, node }
}

export function updateContent(
  nodes: Record<string, FsNode>,
  id: string,
  content: string,
  now = Date.now(),
): Record<string, FsNode> | { error: string } {
  const node = nodes[id]
  if (!node || node.kind === 'folder') return { error: 'not-file' }
  const next: FsNode = {
    ...node,
    content,
    size: textByteSize(content),
    updatedAt: now,
  }
  return { ...nodes, [id]: next }
}

export function renameNode(
  nodes: Record<string, FsNode>,
  id: string,
  name: string,
  now = Date.now(),
): Record<string, FsNode> | { error: string } {
  const node = nodes[id]
  if (!node) return { error: 'missing' }
  if (id === FS_FOLDER_ID.TRASH || id === FS_FOLDER_ID.C_DRIVE) return { error: 'system' }

  const trimmed = name.trim()
  if (!trimmed) return { error: 'empty-name' }

  const parentId = node.parentId
  if (!parentId) return { error: 'no-parent' }

  const siblings = siblingNames(nodes, parentId, id)
  if (siblings.has(trimmed.toLowerCase())) return { error: 'duplicate' }

  return {
    ...nodes,
    [id]: { ...node, name: trimmed, updatedAt: now },
  }
}

export function moveNode(
  nodes: Record<string, FsNode>,
  id: string,
  newParentId: string,
  now = Date.now(),
): Record<string, FsNode> | { error: string } {
  const node = nodes[id]
  const parent = nodes[newParentId]
  if (!node) return { error: 'missing' }
  if (!parent || parent.kind !== 'folder') return { error: 'not-folder' }
  if (id === newParentId) return { error: 'into-self' }
  if (node.parentId === newParentId) return { error: 'same-parent' }
  if (
    id === FS_FOLDER_ID.TRASH ||
    id === FS_FOLDER_ID.C_DRIVE ||
    id === FS_FOLDER_ID.WINDOWS ||
    id === FS_FOLDER_ID.MY_DOCUMENTS ||
    id === FS_FOLDER_ID.DESKTOP ||
    newParentId === FS_FOLDER_ID.TRASH
  ) {
    return { error: 'system' }
  }

  let cursor: FsNode | undefined = parent
  while (cursor) {
    if (cursor.id === id) return { error: 'into-descendant' }
    cursor = cursor.parentId ? nodes[cursor.parentId] : undefined
  }

  const finalName = uniqueNameInFolder(nodes, newParentId, node.name)
  return {
    ...nodes,
    [id]: {
      ...node,
      parentId: newParentId,
      name: finalName,
      originalParentId: undefined,
      updatedAt: now,
    },
  }
}

export function uniqueCopyNameInFolder(
  nodes: Record<string, FsNode>,
  parentId: string,
  originalName: string,
  locale: 'en' | 'ko' = 'ko',
): string {
  const lower = siblingNames(nodes, parentId)
  if (!lower.has(originalName.toLowerCase())) return originalName

  const first = locale === 'ko' ? `복사본 - ${originalName}` : `Copy of ${originalName}`
  if (!lower.has(first.toLowerCase())) return first

  let n = 2
  while (n < 10_000) {
    const candidate =
      locale === 'ko'
        ? `복사본 (${n}) - ${originalName}`
        : `Copy (${n}) of ${originalName}`
    if (!lower.has(candidate.toLowerCase())) return candidate
    n += 1
  }
  return `${originalName}-${Date.now()}`
}

export function copyNode(
  nodes: Record<string, FsNode>,
  id: string,
  targetParentId: string,
  createId: () => string,
  locale: 'en' | 'ko' = 'ko',
  now = Date.now(),
): { nodes: Record<string, FsNode>; node: FsNode } | { error: string } {
  const source = nodes[id]
  const targetParent = nodes[targetParentId]
  if (!source) return { error: 'missing' }
  if (!targetParent || targetParent.kind !== 'folder') return { error: 'not-folder' }
  if (targetParentId === FS_FOLDER_ID.TRASH) return { error: 'trash-parent' }
  if (id === FS_FOLDER_ID.TRASH || id === FS_FOLDER_ID.C_DRIVE) return { error: 'system' }

  if (source.kind === 'folder') {
    let cursor: FsNode | undefined = targetParent
    while (cursor) {
      if (cursor.id === id) return { error: 'into-descendant' }
      cursor = cursor.parentId ? nodes[cursor.parentId] : undefined
    }
  }

  const nextNodes: Record<string, FsNode> = { ...nodes }
  const cloneSubtree = (nodeId: string, parentId: string, isRoot: boolean): FsNode => {
    const orig = nodes[nodeId]
    const newId = createId()
    const name = isRoot
      ? uniqueCopyNameInFolder(nextNodes, parentId, orig.name, locale)
      : orig.name
    const cloned: FsNode = {
      ...orig,
      id: newId,
      parentId,
      originalParentId: undefined,
      name,
      createdAt: now,
      updatedAt: now,
    }
    nextNodes[newId] = cloned

    if (orig.kind === 'folder') {
      const children = Object.values(nodes).filter((child) => child.parentId === nodeId)
      for (const child of children) {
        cloneSubtree(child.id, newId, false)
      }
    }
    return cloned
  }

  const rootClone = cloneSubtree(id, targetParentId, true)
  return { nodes: nextNodes, node: rootClone }
}

export function moveToTrash(
  nodes: Record<string, FsNode>,
  id: string,
  now = Date.now(),
): Record<string, FsNode> | { error: string } {
  const node = nodes[id]
  if (!node) return { error: 'missing' }
  if (node.parentId === FS_FOLDER_ID.TRASH) return nodes
  if (
    id === FS_FOLDER_ID.TRASH ||
    id === FS_FOLDER_ID.C_DRIVE ||
    id === FS_FOLDER_ID.WINDOWS ||
    id === FS_FOLDER_ID.MY_DOCUMENTS ||
    id === FS_FOLDER_ID.DESKTOP
  ) {
    return { error: 'system' }
  }

  return {
    ...nodes,
    [id]: {
      ...node,
      originalParentId: node.parentId ?? undefined,
      parentId: FS_FOLDER_ID.TRASH,
      updatedAt: now,
    },
  }
}

export function restoreFromTrash(
  nodes: Record<string, FsNode>,
  id: string,
  now = Date.now(),
): Record<string, FsNode> | { error: string } {
  const node = nodes[id]
  if (!node || node.parentId !== FS_FOLDER_ID.TRASH) return { error: 'not-in-trash' }

  const preferred = node.originalParentId ?? FS_FOLDER_ID.MY_DOCUMENTS
  const parentId =
    nodes[preferred]?.kind === 'folder' && preferred !== FS_FOLDER_ID.TRASH
      ? preferred
      : FS_FOLDER_ID.MY_DOCUMENTS
  const finalName = uniqueNameInFolder(nodes, parentId, node.name)

  return {
    ...nodes,
    [id]: {
      ...node,
      parentId,
      name: finalName,
      originalParentId: undefined,
      updatedAt: now,
    },
  }
}

export function emptyTrash(nodes: Record<string, FsNode>): Record<string, FsNode> {
  const trashIds = new Set(
    Object.values(nodes)
      .filter((n) => n.parentId === FS_FOLDER_ID.TRASH || n.id === FS_FOLDER_ID.TRASH)
      .map((n) => n.id),
  )

  const toDelete = new Set<string>()
  const mark = (id: string) => {
    if (id === FS_FOLDER_ID.TRASH) return
    toDelete.add(id)
    for (const child of Object.values(nodes)) {
      if (child.parentId === id) mark(child.id)
    }
  }

  for (const id of trashIds) {
    if (id !== FS_FOLDER_ID.TRASH) mark(id)
  }

  const next = { ...nodes }
  for (const id of toDelete) {
    delete next[id]
  }
  return next
}

export function trashItemCount(nodes: Record<string, FsNode>): number {
  return Object.values(nodes).filter((n) => n.parentId === FS_FOLDER_ID.TRASH).length
}

export function searchNodes(nodes: Record<string, FsNode>, query: string): FsSearchHit[] {
  const q = query.trim().toLowerCase()
  if (!q) return []

  const hits: FsSearchHit[] = []
  for (const node of Object.values(nodes)) {
    if (node.kind === 'folder') continue
    if (node.parentId === FS_FOLDER_ID.TRASH) continue
    const inName = node.name.toLowerCase().includes(q)
    const inBody = node.content.toLowerCase().includes(q)
    if (!inName && !inBody) continue
    hits.push({ node, pathLabel: formatPathLabel(node.id, nodes) })
  }

  return hits.sort((a, b) => a.node.name.localeCompare(b.node.name, undefined, { sensitivity: 'base' }))
}

export function extensionForKind(kind: FsNode['kind'], name: string): string {
  const lower = name.toLowerCase()
  if (kind === 'image') {
    if (lower.endsWith('.bmp') || lower.endsWith('.png')) return ''
    return '.bmp'
  }
  if (kind === 'rtf-html') {
    if (lower.endsWith('.wri') || lower.endsWith('.html')) return ''
    return '.wri'
  }
  if (lower.endsWith('.txt')) return ''
  return '.txt'
}

export function kindFromFileName(name: string): FsNodeKind {
  const lower = name.toLowerCase()
  if (/\.(bmp|png|gif|jpg|jpeg)$/.test(lower)) return 'image'
  if (/\.(wri|html|htm|doc)$/.test(lower)) return 'rtf-html'
  return 'text'
}