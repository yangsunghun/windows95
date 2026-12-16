import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { recordRecentDoc } from '../lib/recent-docs'
import * as ops from './fs-operations'
import { formatPathLabel } from './fs-path'
import { loadFsSnapshot, resetFsSnapshot, saveFsSnapshot } from './fs-storage'
import { FsContext, type FsContextValue } from './fs-context'
import type { CreateFileInput, FsNode } from './types'

function newNodeId(): string {
  return `fs:node:${crypto.randomUUID()}`
}

type Props = {
  children: ReactNode
}

export function FsProvider({ children }: Props) {
  const [nodes, setNodes] = useState<Record<string, FsNode>>(() => loadFsSnapshot().nodes)

  useEffect(() => {
    saveFsSnapshot({ version: 1, nodes })
  }, [nodes])

  const listChildren = useCallback((folderId: string) => ops.listChildren(nodes, folderId), [nodes])

  const readNode = useCallback((id: string) => ops.readNode(nodes, id), [nodes])

  const formatPath = useCallback((nodeId: string) => formatPathLabel(nodeId, nodes), [nodes])

  const createFolder = useCallback((parentId: string, name: string): FsNode | null => {
    const result = ops.createFolder(nodes, parentId, name, newNodeId())
    if ('error' in result) return null
    setNodes(result.nodes)
    return result.node
  }, [nodes])

  const createFile = useCallback((input: CreateFileInput): FsNode | null => {
    const result = ops.createFile(nodes, input, newNodeId())
    if ('error' in result) return null
    setNodes(result.nodes)
    recordRecentDoc(result.node.id)
    return result.node
  }, [nodes])

  const updateContent = useCallback((id: string, content: string) => {
    recordRecentDoc(id)
    setNodes((prev) => {
      const result = ops.updateContent(prev, id, content)
      if (typeof result === 'object' && 'error' in result) return prev
      return result
    })
  }, [])

  const renameNode = useCallback((id: string, name: string): boolean => {
    let ok = false
    setNodes((prev) => {
      const result = ops.renameNode(prev, id, name)
      if (typeof result === 'object' && 'error' in result) return prev
      ok = true
      return result
    })
    return ok
  }, [])

  const moveNode = useCallback((id: string, newParentId: string): boolean => {
    let ok = false
    setNodes((prev) => {
      const result = ops.moveNode(prev, id, newParentId)
      if (
        typeof result === 'object' &&
        result !== null &&
        'error' in result &&
        Object.keys(result).length === 1
      ) {
        return prev
      }
      ok = true
      return result as Record<string, FsNode>
    })
    return ok
  }, [])

  const copyNode = useCallback(
    (id: string, targetParentId: string, locale: 'en' | 'ko' = 'ko'): FsNode | null => {
      let created: FsNode | null = null
      setNodes((prev) => {
        const result = ops.copyNode(prev, id, targetParentId, newNodeId, locale)
        if ('error' in result) return prev
        created = result.node
        return result.nodes
      })
      return created
    },
    [],
  )

  const moveToTrash = useCallback((id: string) => {
    setNodes((prev) => {
      const result = ops.moveToTrash(prev, id)
      if (typeof result === 'object' && 'error' in result) return prev
      return result
    })
  }, [])

  const restoreFromTrash = useCallback((id: string): boolean => {
    let ok = false
    setNodes((prev) => {
      const result = ops.restoreFromTrash(prev, id)
      if (typeof result === 'object' && 'error' in result) return prev
      ok = true
      return result
    })
    return ok
  }, [])

  const emptyTrash = useCallback(() => {
    setNodes((prev) => ops.emptyTrash(prev))
  }, [])

  const searchNodes = useCallback((query: string) => ops.searchNodes(nodes, query), [nodes])

  const resetFilesystem = useCallback(() => {
    setNodes(resetFsSnapshot().nodes)
  }, [])

  const trashCount = useMemo(() => ops.trashItemCount(nodes), [nodes])

  const value = useMemo<FsContextValue>(
    () => ({
      nodes,
      trashCount,
      listChildren,
      readNode,
      formatPath,
      createFolder,
      createFile,
      updateContent,
      renameNode,
      moveNode,
      copyNode,
      moveToTrash,
      restoreFromTrash,
      emptyTrash,
      searchNodes,
      resetFilesystem,
    }),
    [
      nodes,
      trashCount,
      listChildren,
      readNode,
      formatPath,
      createFolder,
      createFile,
      updateContent,
      renameNode,
      moveNode,
      copyNode,
      moveToTrash,
      restoreFromTrash,
      emptyTrash,
      searchNodes,
      resetFilesystem,
    ],
  )

  return <FsContext.Provider value={value}>{children}</FsContext.Provider>
}