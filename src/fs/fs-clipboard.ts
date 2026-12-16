import { useEffect, useState } from 'react'

export type FsClipboardMode = 'copy' | 'cut'

export type FsClipboardState = {
  mode: FsClipboardMode
  nodeIds: readonly string[]
} | null

let currentClipboard: FsClipboardState = null
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((fn) => fn())
}

export function getFsClipboard(): FsClipboardState {
  return currentClipboard
}

export function setFsClipboard(mode: FsClipboardMode, nodeIds: readonly string[]): void {
  const unique = Array.from(new Set(nodeIds)).filter(Boolean)
  if (unique.length === 0) return
  currentClipboard = { mode, nodeIds: unique }
  emit()
}

export function clearFsClipboard(): void {
  if (currentClipboard === null) return
  currentClipboard = null
  emit()
}

export function isNodeCut(clipboard: FsClipboardState, nodeId: string): boolean {
  return Boolean(clipboard && clipboard.mode === 'cut' && clipboard.nodeIds.includes(nodeId))
}

export function useFsClipboard(): FsClipboardState {
  const [state, setState] = useState<FsClipboardState>(currentClipboard)

  useEffect(() => {
    const sync = () => setState(currentClipboard)
    listeners.add(sync)
    return () => {
      listeners.delete(sync)
    }
  }, [])

  return state
}
