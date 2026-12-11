import type { PresetDifficulty } from './engine'

export type BestTimeRecord = {
  seconds: number
  name: string
}

export type BestTimesRecords = Record<PresetDifficulty, BestTimeRecord>

const STORAGE_KEY = 'w95.minesweeper.records.v1'

export const DEFAULT_BEST_TIMES: BestTimesRecords = {
  beginner: { seconds: 999, name: '' },
  intermediate: { seconds: 999, name: '' },
  expert: { seconds: 999, name: '' },
}

function sanitizeRecord(raw: unknown): BestTimeRecord {
  if (!raw || typeof raw !== 'object') return { seconds: 999, name: '' }
  const candidate = raw as Partial<BestTimeRecord>
  const seconds =
    typeof candidate.seconds === 'number' && Number.isFinite(candidate.seconds)
      ? Math.max(0, Math.min(999, Math.floor(candidate.seconds)))
      : 999
  const name = typeof candidate.name === 'string' ? candidate.name.slice(0, 32) : ''
  return { seconds, name }
}

export function loadBestTimes(): BestTimesRecords {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return {
        beginner: { ...DEFAULT_BEST_TIMES.beginner },
        intermediate: { ...DEFAULT_BEST_TIMES.intermediate },
        expert: { ...DEFAULT_BEST_TIMES.expert },
      }
    }
    const parsed = JSON.parse(raw) as Partial<Record<PresetDifficulty, unknown>>
    return {
      beginner: sanitizeRecord(parsed.beginner),
      intermediate: sanitizeRecord(parsed.intermediate),
      expert: sanitizeRecord(parsed.expert),
    }
  } catch {
    return {
      beginner: { ...DEFAULT_BEST_TIMES.beginner },
      intermediate: { ...DEFAULT_BEST_TIMES.intermediate },
      expert: { ...DEFAULT_BEST_TIMES.expert },
    }
  }
}

export function saveBestTimes(records: BestTimesRecords): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  } catch {
    // ignore storage quota errors
  }
}

export function resetBestTimes(): BestTimesRecords {
  const fresh: BestTimesRecords = {
    beginner: { ...DEFAULT_BEST_TIMES.beginner },
    intermediate: { ...DEFAULT_BEST_TIMES.intermediate },
    expert: { ...DEFAULT_BEST_TIMES.expert },
  }
  saveBestTimes(fresh)
  return fresh
}
