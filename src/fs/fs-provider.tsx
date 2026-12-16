import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { recordRecentDoc } from '../lib/recent-docs'
import * as ops from './fs-operations'
import { formatPathLabel } from './fs-path'
import { loadFsSnapshot, resetFsSnapshot, saveFsSnapshot } from './fs-storage'
import { FsContext, type FsContextValue } from './fs-context'
import type { CreateFileInput, FsNode } from './types'

const MAX_UNDO_DEPTH = 20

type FsState = {
  nodes: Record<string, FsNode>
  undoStack: Record<string, FsNode>[]
}

function pushUndo(
  stack: readonly Record<string, FsNode>[],
  snapshot: Record<string, FsNode>,
): Record<string, FsNode>[] {
  const next = [...stack, snapshot]
  return next.length > MAX_UNDO_DEPTH ? next.slice(next.length - MAX_UNDO_DEPTH) : next
}

function newNodeId(): string {
  return `fs:node:${crypto.randomUUID()}`
}

type Props = {
  children: ReactNode
}

export function FsProvider({ children }: Props) {
  const [state, setState] = useState<FsState>(() => ({
    nodes: loadFsSnapshot().nodes,
    undoStack: [],
  }))
  const { nodes, undoStack } = state
  const isFirstRenderRef = useRef(true)
  const dirtyRef = useRef(false)
  const latestNodesRef = useRef(nodes)

  useEffect(() => {
    latestNodesRef.current = nodes
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false
      return
    }
    dirtyRef.current = true
    const timerId = window.setTimeout(() => {
      if (!dirtyRef.current) return
      dirtyRef.current = false
      saveFsSnapshot({ version: 1, nodes: latestNodesRef.current })
    }, 250)
    return () => window.clearTimeout(timerId)
  }, [nodes])

  useEffect(() => {
    const flush = () => {
      if (!dirtyRef.current) return
      dirtyRef.current = false
      saveFsSnapshot({ version: 1, nodes: latestNodesRef.current })
    }
    window.addEventListener('beforeunload', flush)
    return () => {
      window.removeEventListener('beforeunload', flush)
      flush()
    }
  }, [])

  const listChildren = useCallback((folderId: string) => ops.listChildren(nodes, folderId), [nodes])

  const readNode = useCallback((id: string) => ops.readNode(nodes, id), [nodes])

  const formatPath = useCallback((nodeId: string) => formatPathLabel(nodeId, nodes), [nodes])

  const createFolder = useCallback(
    (parentId: string, name: string): FsNode | null => {
      const result = ops.createFolder(nodes, parentId, name, newNodeId())
      if ('error' in result) return null
      setState((prev) => ({
        nodes: result.nodes,
        undoStack: pushUndo(prev.undoStack, prev.nodes),
      }))
      return result.node
    },
    [nodes],
  )

  const createFile = useCallback(
    (input: CreateFileInput): FsNode | null => {
      const result = ops.createFile(nodes, input, newNodeId())
      if ('error' in result) return null
      setState((prev) => ({
        nodes: result.nodes,
        undoStack: pushUndo(prev.undoStack, prev.nodes),
      }))
      recordRecentDoc(result.node.id)
      return result.node
    },
    [nodes],
  )

  const updateContent = useCallback((id: string, content: string) => {
    recordRecentDoc(id)
    setState((prev) => {
      const result = ops.updateContent(prev.nodes, id, content)
      if (typeof result === 'object' && 'error' in result) return prev
      return { ...prev, nodes: result }
    })
  }, [])

  const renameNode = useCallback((id: string, name: string): boolean => {
    let ok = false
    setState((prev) => {
      const result = ops.renameNode(prev.nodes, id, name)
      if (typeof result === 'object' && 'error' in result) return prev
      ok = true
      return {
        nodes: result,
        undoStack: pushUndo(prev.undoStack, prev.nodes),
      }
    })
    return ok
  }, [])

  const moveNode = useCallback((id: string, newParentId: string): boolean => {
    let ok = false
    setState((prev) => {
      const result = ops.moveNode(prev.nodes, id, newParentId)
      if (
        typeof result === 'object' &&
        result !== null &&
        'error' in result &&
        Object.keys(result).length === 1
      ) {
        return prev
      }
      ok = true
      return {
        nodes: result as Record<string, FsNode>,
        undoStack: pushUndo(prev.undoStack, prev.nodes),
      }
    })
    return ok
  }, [])

  const copyNode = useCallback(
    (id: string, targetParentId: string, locale: 'en' | 'ko' = 'ko'): FsNode | null => {
      let created: FsNode | null = null
      setState((prev) => {
        const result = ops.copyNode(prev.nodes, id, targetParentId, newNodeId, locale)
        if ('error' in result) return prev
        created = result.node
        return {
          nodes: result.nodes,
          undoStack: pushUndo(prev.undoStack, prev.nodes),
        }
      })
      return created
    },
    [],
  )

  const moveToTrash = useCallback((id: string) => {
    setState((prev) => {
      const result = ops.moveToTrash(prev.nodes, id)
      if (typeof result === 'object' && 'error' in result) return prev
      return {
        nodes: result,
        undoStack: pushUndo(prev.undoStack, prev.nodes),
      }
    })
  }, [])

  const restoreFromTrash = useCallback((id: string): boolean => {
    let ok = false
    setState((prev) => {
      const result = ops.restoreFromTrash(prev.nodes, id)
      if (typeof result === 'object' && 'error' in result) return prev
      ok = true
      return {
        nodes: result,
        undoStack: pushUndo(prev.undoStack, prev.nodes),
      }
    })
    return ok
  }, [])

  const emptyTrash = useCallback(() => {
    setState((prev) => ({
      nodes: ops.emptyTrash(prev.nodes),
      undoStack: [],
    }))
  }, [])

  const undo = useCallback((): boolean => {
    let undone = false
    setState((prev) => {
      if (prev.undoStack.length === 0) return prev
      const previousNodes = prev.undoStack[prev.undoStack.length - 1]
      undone = true
      return {
        nodes: previousNodes,
        undoStack: prev.undoStack.slice(0, -1),
      }
    })
    return undone
  }, [])

  const searchNodes = useCallback((query: string) => ops.searchNodes(nodes, query), [nodes])

  const resetFilesystem = useCallback(() => {
    setState({
      nodes: resetFsSnapshot().nodes,
      undoStack: [],
    })
  }, [])

  const trashCount = useMemo(() => ops.trashItemCount(nodes), [nodes])
  const canUndo = undoStack.length > 0

  const value = useMemo<FsContextValue>(
    () => ({
      nodes,
      trashCount,
      canUndo,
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
      undo,
      searchNodes,
      resetFilesystem,
    }),
    [
      nodes,
      trashCount,
      canUndo,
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
      undo,
      searchNodes,
      resetFilesystem,
    ],
  )

  return <FsContext.Provider value={value}>{children}</FsContext.Provider>
}
