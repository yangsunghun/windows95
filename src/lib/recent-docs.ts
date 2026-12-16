import { useSyncExternalStore } from 'react'

const STORAGE_KEY = 'w95.recent-docs.v1'
const MAX_RECENT = 12
const INITIAL_RECENT: readonly string[] = [
  'fs:c:my-documents:welcome',
  'fs:c:windows:readme',
]

function loadRecent(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null) return [...INITIAL_RECENT]
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [...INITIAL_RECENT]
    return parsed.filter((id): id is string => typeof id === 'string').slice(0, MAX_RECENT)
  } catch {
    return [...INITIAL_RECENT]
  }
}

let currentRecent: string[] = loadRecent()
const listeners = new Set<() => void>()

function persist(next: string[]): void {
  currentRecent = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
  listeners.forEach((fn) => fn())
}

export function recordRecentDoc(nodeId: string): void {
  const next = [nodeId, ...currentRecent.filter((id) => id !== nodeId)].slice(0, MAX_RECENT)
  persist(next)
}

export function clearRecentDocs(): void {
  persist([])
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot(): readonly string[] {
  return currentRecent
}

export function useRecentDocs(): readonly string[] {
  return useSyncExternalStore(subscribe, getSnapshot)
}
