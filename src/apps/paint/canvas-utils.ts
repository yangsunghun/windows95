export const PAINT_PALETTE_TOP = [
  '#000000',
  '#808080',
  '#800000',
  '#808000',
  '#008000',
  '#008080',
  '#000080',
  '#800080',
  '#808040',
  '#004040',
  '#0080ff',
  '#004080',
  '#4000ff',
  '#804000',
] as const

export const PAINT_PALETTE_BOTTOM = [
  '#ffffff',
  '#c0c0c0',
  '#ff0000',
  '#ffff00',
  '#00ff00',
  '#00ffff',
  '#0000ff',
  '#ff00ff',
  '#ffff80',
  '#00ff80',
  '#80ffff',
  '#8080ff',
  '#ff0080',
  '#ff8040',
] as const

export function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return [r, g, b, 255]
}

export function rgbaToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => n.toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

export function floodFill(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  fillHex: string,
): boolean {
  const { width, height } = ctx.canvas
  const sx = Math.floor(startX)
  const sy = Math.floor(startY)
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return false

  const img = ctx.getImageData(0, 0, width, height)
  const data = img.data
  const startIdx = (sy * width + sx) * 4
  const tr = data[startIdx]
  const tg = data[startIdx + 1]
  const tb = data[startIdx + 2]
  const ta = data[startIdx + 3]

  const [fr, fg, fb, fa] = hexToRgba(fillHex)
  if (tr === fr && tg === fg && tb === fb && ta === fa) return false

  const visited = new Uint8Array(width * height)
  const stack: number[] = [sx, sy]

  const matches = (idx: number) =>
    data[idx] === tr &&
    data[idx + 1] === tg &&
    data[idx + 2] === tb &&
    data[idx + 3] === ta

  while (stack.length > 0) {
    const y = stack.pop()!
    const x = stack.pop()!
    const flat = y * width + x
    if (visited[flat]) continue
    visited[flat] = 1

    const idx = flat * 4
    if (!matches(idx)) continue

    data[idx] = fr
    data[idx + 1] = fg
    data[idx + 2] = fb
    data[idx + 3] = fa

    if (x > 0) {
      stack.push(x - 1, y)
    }
    if (x + 1 < width) {
      stack.push(x + 1, y)
    }
    if (y > 0) {
      stack.push(x, y - 1)
    }
    if (y + 1 < height) {
      stack.push(x, y + 1)
    }
  }

  ctx.putImageData(img, 0, 0)
  return true
}

export function drawBresenhamLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  size: number,
  color: string,
) {
  ctx.fillStyle = color
  let cx = Math.round(x0)
  let cy = Math.round(y0)
  const tx = Math.round(x1)
  const ty = Math.round(y1)
  const dx = Math.abs(tx - cx)
  const dy = Math.abs(ty - cy)
  const sx = cx < tx ? 1 : -1
  const sy = cy < ty ? 1 : -1
  let err = dx - dy
  const half = Math.floor(size / 2)

  while (true) {
    ctx.fillRect(cx - half, cy - half, size, size)
    if (cx === tx && cy === ty) break
    const e2 = 2 * err
    if (e2 > -dy) {
      err -= dy
      cx += sx
    }
    if (e2 < dx) {
      err += dx
      cy += sy
    }
  }
}

export function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const rx = Math.min(x, x + w)
  const ry = Math.min(y, y + h)
  const rw = Math.abs(w)
  const rh = Math.abs(h)
  const r = Math.min(10, rw / 4, rh / 4)
  ctx.beginPath()
  ctx.moveTo(rx + r, ry)
  ctx.lineTo(rx + rw - r, ry)
  ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r)
  ctx.lineTo(rx + rw, ry + rh - r)
  ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - r, ry + rh)
  ctx.lineTo(rx + r, ry + rh)
  ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - r)
  ctx.lineTo(rx, ry + r)
  ctx.quadraticCurveTo(rx, ry, rx + r, ry)
  ctx.closePath()
}

export function invertCanvasColors(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas
  const img = ctx.getImageData(0, 0, width, height)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 255 - d[i]
    d[i + 1] = 255 - d[i + 1]
    d[i + 2] = 255 - d[i + 2]
  }
  ctx.putImageData(img, 0, 0)
}

export function flipCanvas(ctx: CanvasRenderingContext2D, axis: 'h' | 'v') {
  const { width, height } = ctx.canvas
  const temp = document.createElement('canvas')
  temp.width = width
  temp.height = height
  const tctx = temp.getContext('2d')
  if (!tctx) return
  tctx.drawImage(ctx.canvas, 0, 0)

  ctx.save()
  ctx.clearRect(0, 0, width, height)
  if (axis === 'h') {
    ctx.translate(width, 0)
    ctx.scale(-1, 1)
  } else {
    ctx.translate(0, height)
    ctx.scale(1, -1)
  }
  ctx.drawImage(temp, 0, 0)
  ctx.restore()
}
