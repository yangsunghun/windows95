import { useSyncExternalStore } from 'react'
import type { ScoringMode } from './engine'

export type SolitaireDrawKey = 'draw1' | 'draw3'

export type SolitaireRecord = {
  id: string
  name: string
  score: number
  scoring: ScoringMode
  drawCount: 1 | 3
  seconds: number | null
  moves: number
  createdAt: number
}

export type SolitaireRecordCandidate = Omit<SolitaireRecord, 'id' | 'name' | 'createdAt'>

export type SolitaireRankingStore = {
  draw1: readonly SolitaireRecord[]
  draw3: readonly SolitaireRecord[]
  lastPlayerName: string
}

const STORAGE_KEY = 'w95.solitaire.records.v1'
export const MAX_SOLITAIRE_RANKINGS = 10

const EMPTY_STORE: SolitaireRankingStore = {
  draw1: [],
  draw3: [],
  lastPlayerName: '',
}

export function drawKeyForCount(drawCount: 1 | 3): SolitaireDrawKey {
  return drawCount === 3 ? 'draw3' : 'draw1'
}

/**
 * Higher score first (scored modes beat 'none'), then faster timed finish,
 * then fewer moves, then earlier achievement.
 */
export function compareSolitaireRecords(
  a: Pick<SolitaireRecord, 'score' | 'scoring' | 'seconds' | 'moves' | 'createdAt'>,
  b: Pick<SolitaireRecord, 'score' | 'scoring' | 'seconds' | 'moves' | 'createdAt'>,
): number {
  const aScored = a.scoring !== 'none' ? 1 : 0
  const bScored = b.scoring !== 'none' ? 1 : 0
  if (aScored !== bScored) return bScored - aScored

  if (aScored === 1 && a.score !== b.score) {
    return b.score - a.score
  }

  const aSec = a.seconds ?? Number.POSITIVE_INFINITY
  const bSec = b.seconds ?? Number.POSITIVE_INFINITY
  if (aSec !== bSec) return aSec - bSec

  if (a.moves !== b.moves) return a.moves - b.moves
  return a.createdAt - b.createdAt
}

function sanitizeEntry(raw: unknown, fallbackDraw: 1 | 3): SolitaireRecord | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<SolitaireRecord>
  if (typeof r.id !== 'string' || !r.id) return null
  const scoring: ScoringMode =
    r.scoring === 'vegas' || r.scoring === 'none' ? r.scoring : 'standard'
  const drawCount: 1 | 3 = r.drawCount === 3 ? 3 : r.drawCount === 1 ? 1 : fallbackDraw
  const score =
    typeof r.score === 'number' && Number.isFinite(r.score) ? Math.trunc(r.score) : 0
  const seconds =
    typeof r.seconds === 'number' && Number.isFinite(r.seconds) && r.seconds >= 0
      ? Math.floor(r.seconds)
      : null
  const moves =
    typeof r.moves === 'number' && Number.isFinite(r.moves) && r.moves >= 0
      ? Math.floor(r.moves)
      : 0
  const createdAt =
    typeof r.createdAt === 'number' && Number.isFinite(r.createdAt) ? r.createdAt : 0
  const name = typeof r.name === 'string' ? r.name.slice(0, 24) : ''
  return { id: r.id, name, score, scoring, drawCount, seconds, moves, createdAt }
}

function sanitizeList(raw: unknown, drawCount: 1 | 3): SolitaireRecord[] {
  if (!Array.isArray(raw)) return []
  const cleaned: SolitaireRecord[] = []
  for (const item of raw) {
    const entry = sanitizeEntry(item, drawCount)
    if (entry) cleaned.push(entry)
  }
  return cleaned.sort(compareSolitaireRecords).slice(0, MAX_SOLITAIRE_RANKINGS)
}

function readFromStorage(): SolitaireRankingStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY_STORE
    const parsed = JSON.parse(raw) as Partial<SolitaireRankingStore>
    return {
      draw1: sanitizeList(parsed.draw1, 1),
      draw3: sanitizeList(parsed.draw3, 3),
      lastPlayerName:
        typeof parsed.lastPlayerName === 'string' ? parsed.lastPlayerName.slice(0, 24) : '',
    }
  } catch {
    return EMPTY_STORE
  }
}

let cachedSnapshot: SolitaireRankingStore | null = null
const listeners = new Set<() => void>()

function getSnapshot(): SolitaireRankingStore {
  if (cachedSnapshot === null) {
    cachedSnapshot = readFromStorage()
  }
  return cachedSnapshot
}

function writeStore(next: SolitaireRankingStore): void {
  cachedSnapshot = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // ignore storage quota errors
  }
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return
    cachedSnapshot = readFromStorage()
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function useSolitaireRecords(): SolitaireRankingStore {
  return useSyncExternalStore(subscribe, getSnapshot)
}

export function getSolitaireRecords(): SolitaireRankingStore {
  return getSnapshot()
}

/** Returns 1-based rank if the candidate enters the Top 10 for its draw mode, or null otherwise. */
export function previewSolitaireRank(
  store: SolitaireRankingStore,
  candidate: SolitaireRecordCandidate,
): number | null {
  const key = drawKeyForCount(candidate.drawCount)
  const list = store[key]
  const probe = { ...candidate, createdAt: Date.now() }
  let insertIdx = list.findIndex((existing) => compareSolitaireRecords(probe, existing) < 0)
  if (insertIdx === -1) insertIdx = list.length
  if (insertIdx >= MAX_SOLITAIRE_RANKINGS) return null
  return insertIdx + 1
}

export function addSolitaireRecord(
  candidate: SolitaireRecordCandidate,
  name: string,
): { entry: SolitaireRecord; rank: number } {
  const current = getSnapshot()
  const key = drawKeyForCount(candidate.drawCount)
  const trimmed = name.trim().slice(0, 24)
  const entry: SolitaireRecord = {
    ...candidate,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: trimmed,
    createdAt: Date.now(),
  }

  const merged = [...current[key], entry]
    .sort(compareSolitaireRecords)
    .slice(0, MAX_SOLITAIRE_RANKINGS)
  const rank = merged.findIndex((item) => item.id === entry.id) + 1

  const next: SolitaireRankingStore = {
    ...current,
    [key]: merged,
    lastPlayerName: trimmed || current.lastPlayerName,
  }
  writeStore(next)
  return { entry, rank }
}

export function resetSolitaireRecords(mode?: SolitaireDrawKey): void {
  const current = getSnapshot()
  if (!mode) {
    writeStore({ draw1: [], draw3: [], lastPlayerName: current.lastPlayerName })
    return
  }
  writeStore({
    ...current,
    [mode]: [],
  })
}
