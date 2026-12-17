export type FsNodeKind = 'folder' | 'text' | 'rtf-html' | 'image' | 'shortcut'

export type FsNode = {
  id: string
  parentId: string | null
  /** Set when the item lives in the recycle bin. */
  originalParentId?: string
  name: string
  kind: FsNodeKind
  content: string
  createdAt: number
  updatedAt: number
  size: number
}

export type FsSnapshot = {
  version: 1
  nodes: Record<string, FsNode>
}

export const FS_FOLDER_ID = {
  TRASH: 'fs:trash',
  C_DRIVE: 'fs:c:',
  WINDOWS: 'fs:c:windows',
  MY_DOCUMENTS: 'fs:c:my-documents',
  DESKTOP: 'fs:c:desktop',
} as const

export type FsFolderId = (typeof FS_FOLDER_ID)[keyof typeof FS_FOLDER_ID]

export type CreateFileInput = {
  parentId: string
  name: string
  kind: FsNodeKind
  content?: string
}

export type FsSearchHit = {
  node: FsNode
  pathLabel: string
}