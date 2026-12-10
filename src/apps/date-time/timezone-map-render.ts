import type { ZoneMapId } from './timezone-map-ids'

export const MAP_W = 356
export const MAP_H = 184
export const INDEX_MAP_SRC = '/datetime/world-index.bmp'

/** Win95 timedate.cpl display colors (inactive). */
const LAND = [0, 128, 0] as const
/** Inactive ocean — single navy (Win95 post-RTM display palette). */
const SEA = [0, 0, 128] as const

/** Selected zone (pre–build 842 style highlight). */
const LAND_HI = [0, 255, 0] as const
const SEA_HI = [0, 0, 255] as const

export type IndexMapData = {
  readonly width: number
  readonly height: number
  readonly rowBytes: number
  readonly pixels: Uint8Array
}

let indexMapPromise: Promise<IndexMapData> | null = null

export function loadIndexMap(): Promise<IndexMapData> {
  if (!indexMapPromise) {
    indexMapPromise = fetch(INDEX_MAP_SRC)
      .then((r) => {
        if (!r.ok) throw new Error(`failed to load ${INDEX_MAP_SRC}`)
        return r.arrayBuffer()
      })
      .then(parseIndexBmp)
  }
  return indexMapPromise
}

export function parseIndexBmp(buffer: ArrayBuffer): IndexMapData {
  const view = new DataView(buffer)
  if (view.getUint8(0) !== 0x42 || view.getUint8(1) !== 0x4d) {
    throw new Error('not a BMP')
  }
  const offset = view.getUint32(10, true)
  const width = view.getInt32(18, true)
  const height = Math.abs(view.getInt32(22, true))
  const bpp = view.getUint16(28, true)
  if (bpp !== 8) {
    throw new Error(`expected 8bpp index map, got ${bpp}`)
  }
  const rowBytes = Math.ceil(width / 4) * 4
  const pixels = new Uint8Array(buffer, offset, rowBytes * height)
  return { width, height, rowBytes, pixels }
}

export function isLandZone(index: number): boolean {
  if (index <= 47) return index % 2 === 1
  if (index >= 64 && index <= 89) {
    if (index === 78 || index === 88) return false
    if (index % 2 === 1) return true
    return (
      index === 64 ||
      index === 65 ||
      index === 66 ||
      index === 67 ||
      index === 68 ||
      index === 69 ||
      index === 70 ||
      index === 71 ||
      index === 73 ||
      index === 74 ||
      index === 75 ||
      index === 76 ||
      index === 77 ||
      index === 80 ||
      index === 81 ||
      index === 82 ||
      index === 83 ||
      index === 84 ||
      index === 85 ||
      index === 86 ||
      index === 87
    )
  }
  return index % 2 === 1
}

function baseRgb(index: number): [number, number, number] {
  if (isLandZone(index)) {
    return [...LAND]
  }
  return [...SEA]
}

function displayRgb(index: number, selected: ZoneMapId): [number, number, number] {
  if (index === selected.sea && index === selected.land) {
    return isLandZone(index) ? [...LAND_HI] : [...SEA_HI]
  }
  if (index === selected.land) {
    return [...LAND_HI]
  }
  if (index === selected.sea) {
    return [...SEA_HI]
  }
  return baseRgb(index)
}

export function paintTimezoneMap(
  ctx: CanvasRenderingContext2D,
  map: IndexMapData,
  selected: ZoneMapId,
): void {
  const { width, height, rowBytes, pixels } = map
  const image = ctx.createImageData(width, height)
  const data = image.data

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = pixels[y * rowBytes + x]!
      const [r, g, b] = displayRgb(index, selected)
      const off = (y * width + x) * 4
      data[off] = r
      data[off + 1] = g
      data[off + 2] = b
      data[off + 3] = 255
    }
  }

  ctx.putImageData(image, 0, 0)
}