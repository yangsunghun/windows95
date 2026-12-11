/** Win95 Control Panel → Desktop 8×8 two-color patterns (CONTROL.INI [Patterns]). */

export type PatternId =
  | 'none'
  | 'bricks'
  | 'buttons'
  | 'cargo-net'
  | 'circuits'
  | 'cobblestones'
  | 'colosseum'
  | 'daisies'
  | 'dizzy'
  | 'field-effect'
  | 'key'
  | 'live-wire'
  | 'plaid'
  | 'rounder'
  | 'scales'
  | 'stone'
  | 'thatches'
  | 'tile'
  | 'triangles'
  | 'waffles-revenge'

export const PATTERN_OPTIONS: readonly PatternId[] = [
  'none',
  'bricks',
  'buttons',
  'cargo-net',
  'circuits',
  'cobblestones',
  'colosseum',
  'daisies',
  'dizzy',
  'field-effect',
  'key',
  'live-wire',
  'plaid',
  'rounder',
  'scales',
  'stone',
  'thatches',
  'tile',
  'triangles',
  'waffles-revenge',
] as const

/** Eight decimal row masks per pattern (MSB = left pixel). */
export const PATTERN_ROW_MASKS: Record<Exclude<PatternId, 'none'>, readonly number[]> = {
  bricks: [187, 95, 174, 93, 186, 117, 234, 245],
  buttons: [170, 125, 198, 71, 198, 127, 190, 85],
  'cargo-net': [120, 49, 19, 135, 225, 200, 140, 30],
  circuits: [82, 41, 132, 66, 148, 41, 66, 132],
  cobblestones: [40, 68, 146, 171, 214, 108, 56, 16],
  colosseum: [130, 1, 1, 1, 171, 85, 170, 85],
  daisies: [30, 140, 216, 253, 191, 27, 49, 120],
  dizzy: [62, 7, 225, 7, 62, 112, 195, 112],
  'field-effect': [86, 89, 166, 154, 101, 149, 106, 169],
  key: [254, 2, 250, 138, 186, 162, 190, 128],
  'live-wire': [239, 239, 14, 254, 254, 254, 224, 239],
  plaid: [240, 240, 240, 240, 170, 85, 170, 85],
  rounder: [215, 147, 40, 215, 40, 147, 213, 215],
  scales: [225, 42, 37, 146, 85, 152, 62, 247],
  stone: [174, 77, 239, 255, 8, 77, 174, 77],
  thatches: [248, 116, 34, 71, 143, 23, 34, 113],
  tile: [69, 130, 1, 0, 1, 130, 69, 170],
  triangles: [135, 7, 6, 4, 0, 247, 231, 199],
  'waffles-revenge': [77, 154, 8, 85, 239, 154, 77, 154],
}

const patternUrlCache = new Map<string, string>()

export function patternMasksToDataUrl(
  rows: readonly number[],
  foreground: string,
  background: string,
): string {
  const canvas = document.createElement('canvas')
  canvas.width = 8
  canvas.height = 8
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  for (let y = 0; y < 8; y++) {
    const row = rows[y] ?? 0
    for (let x = 0; x < 8; x++) {
      const bit = (row >> (7 - x)) & 1
      ctx.fillStyle = bit ? foreground : background
      ctx.fillRect(x, y, 1, 1)
    }
  }
  return canvas.toDataURL('image/png')
}

export function getPatternTileUrl(
  pattern: PatternId,
  foreground: string,
  background: string,
  customRows?: readonly number[] | null,
): string | null {
  if (pattern === 'none' && !customRows) return null
  if (typeof document === 'undefined') return null

  const rows =
    customRows ??
    (pattern === 'none' ? null : PATTERN_ROW_MASKS[pattern])
  if (!rows || rows.length !== 8) return null

  const key = `${pattern}:${customRows ? customRows.join(',') : ''}:${foreground}:${background}`
  const cached = patternUrlCache.get(key)
  if (cached) return cached

  const url = patternMasksToDataUrl(rows, foreground, background)
  patternUrlCache.set(key, url)
  return url
}