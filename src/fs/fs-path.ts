import { FS_FOLDER_ID, type FsNode } from './types'

const DRIVE_LABEL = 'C:'

export function getPathSegments(nodeId: string, nodes: Record<string, FsNode>): string[] {
  const segments: string[] = []
  let current: FsNode | undefined = nodes[nodeId]
  const guard = new Set<string>()

  while (current && !guard.has(current.id)) {
    guard.add(current.id)
    if (current.id === FS_FOLDER_ID.TRASH) {
      segments.unshift('Recycle Bin')
      break
    }
    if (current.id === FS_FOLDER_ID.C_DRIVE) {
      segments.unshift(DRIVE_LABEL)
      break
    }
    segments.unshift(current.name)
    if (!current.parentId) break
    current = nodes[current.parentId]
  }

  return segments
}

export function formatPathLabel(nodeId: string, nodes: Record<string, FsNode>): string {
  const segments = getPathSegments(nodeId, nodes)
  if (segments.length === 0) return DRIVE_LABEL
  if (segments[0] === DRIVE_LABEL) {
    return segments.length === 1 ? DRIVE_LABEL : `${DRIVE_LABEL}\\${segments.slice(1).join('\\')}`
  }
  return segments.join('\\')
}

export function parentFolderIdForDisplay(node: FsNode): string | null {
  if (node.parentId === FS_FOLDER_ID.TRASH) return FS_FOLDER_ID.TRASH
  return node.parentId
}