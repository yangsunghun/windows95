import { createContext } from 'react'
import type { CreateFileInput, FsNode, FsSearchHit } from './types'

export type FsContextValue = {
  nodes: Record<string, FsNode>
  trashCount: number
  canUndo: boolean
  listChildren: (folderId: string) => FsNode[]
  readNode: (id: string) => FsNode | undefined
  formatPath: (nodeId: string) => string
  createFolder: (parentId: string, name: string) => FsNode | null
  createFile: (input: CreateFileInput) => FsNode | null
  updateContent: (id: string, content: string) => void
  renameNode: (id: string, name: string) => boolean
  moveNode: (id: string, newParentId: string) => boolean
  copyNode: (id: string, targetParentId: string, locale?: 'en' | 'ko') => FsNode | null
  moveToTrash: (id: string) => void
  restoreFromTrash: (id: string) => boolean
  emptyTrash: () => void
  undo: () => boolean
  searchNodes: (query: string) => FsSearchHit[]
  resetFilesystem: () => void
}

export const FsContext = createContext<FsContextValue | null>(null)