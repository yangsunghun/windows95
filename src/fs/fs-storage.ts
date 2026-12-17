import { createInitialFsSnapshot } from './initial-fs'
import type { FsNode, FsSnapshot } from './types'

const STORAGE_KEY = 'w95.fs.v1'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isFsNode(value: unknown): value is FsNode {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    (value.parentId === null || typeof value.parentId === 'string') &&
    typeof value.name === 'string' &&
    (value.kind === 'folder' ||
      value.kind === 'text' ||
      value.kind === 'rtf-html' ||
      value.kind === 'image' ||
      value.kind === 'shortcut') &&
    typeof value.content === 'string' &&
    typeof value.createdAt === 'number' &&
    typeof value.updatedAt === 'number' &&
    typeof value.size === 'number'
  )
}

function parseSnapshot(raw: string): FsSnapshot | null {
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!isRecord(parsed) || parsed.version !== 1 || !isRecord(parsed.nodes)) return null
    const nodes: Record<string, FsNode> = {}
    for (const [id, node] of Object.entries(parsed.nodes)) {
      if (!isFsNode(node) || node.id !== id) return null
      nodes[id] = node
    }
    return { version: 1, nodes }
  } catch {
    return null
  }
}

function mergeWithSeed(stored: FsSnapshot): FsSnapshot {
  const seed = createInitialFsSnapshot()
  const nodes = { ...seed.nodes, ...stored.nodes }
  return { version: 1, nodes }
}

export function loadFsSnapshot(): FsSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialFsSnapshot()
    const parsed = parseSnapshot(raw)
    if (!parsed) return createInitialFsSnapshot()
    return mergeWithSeed(parsed)
  } catch {
    return createInitialFsSnapshot()
  }
}

export function saveFsSnapshot(snapshot: FsSnapshot): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
  } catch {
    // ignore quota errors
  }
}

export function resetFsSnapshot(): FsSnapshot {
  const fresh = createInitialFsSnapshot()
  saveFsSnapshot(fresh)
  return fresh
}