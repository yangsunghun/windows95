import { useEffect, useRef } from 'react'
import type { ScreensaverId } from '../theme/display-settings'

type Props = {
  saverId: ScreensaverId
  onDismiss: () => void
}

type BouncingWin = { x: number; y: number; vx: number; vy: number; w: number; h: number }

type MystLine = { x1: number; y1: number; x2: number; y2: number; vx1: number; vy1: number; vx2: number; vy2: number }

export function ScreensaverOverlay({ saverId, onDismiss }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let running = true

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

  if (saverId === 'starfield') {
      const stars = Array.from({ length: 180 }, () => ({
        x: Math.random() * canvas.width - canvas.width / 2,
        y: Math.random() * canvas.height - canvas.height / 2,
        z: Math.random() * canvas.width,
      }))

      const draw = () => {
        if (!running) return
        ctx.fillStyle = '#000000'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        const cx = canvas.width / 2
        const cy = canvas.height / 2

        for (const star of stars) {
          star.z -= 6
          if (star.z <= 0) {
            star.x = Math.random() * canvas.width - cx
            star.y = Math.random() * canvas.height - cy
            star.z = canvas.width
          }
          const k = 128 / star.z
          const px = star.x * k + cx
          const py = star.y * k + cy
          if (px < 0 || px >= canvas.width || py < 0 || py >= canvas.height) continue
          const size = (1 - star.z / canvas.width) * 3
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(px, py, Math.max(1, size), Math.max(1, size))
        }
        raf = requestAnimationFrame(draw)
      }
      draw()
    } else if (saverId === 'flying-windows') {
      const wins: BouncingWin[] = Array.from({ length: 10 }, () => ({
        x: Math.random() * Math.max(1, canvas.width - 120),
        y: Math.random() * Math.max(1, canvas.height - 90),
        vx: (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random()),
        vy: (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random()),
        w: 88 + Math.random() * 40,
        h: 64 + Math.random() * 28,
      }))

      const drawWin = (win: BouncingWin) => {
        ctx.fillStyle = '#c0c0c0'
        ctx.fillRect(win.x, win.y, win.w, win.h)
        ctx.fillStyle = '#000080'
        ctx.fillRect(win.x + 2, win.y + 2, win.w - 4, 18)
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 1
        ctx.strokeRect(win.x + 0.5, win.y + 0.5, win.w - 1, win.h - 1)
        ctx.strokeStyle = '#808080'
        ctx.beginPath()
        ctx.moveTo(win.x, win.y + win.h)
        ctx.lineTo(win.x + win.w, win.y + win.h)
        ctx.lineTo(win.x + win.w, win.y)
        ctx.stroke()
      }

      const draw = () => {
        if (!running) return
        ctx.fillStyle = '#008080'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        for (const win of wins) {
          win.x += win.vx
          win.y += win.vy
          if (win.x <= 0 || win.x + win.w >= canvas.width) win.vx *= -1
          if (win.y <= 0 || win.y + win.h >= canvas.height) win.vy *= -1
          drawWin(win)
        }
        raf = requestAnimationFrame(draw)
      }
      draw()
    } else if (saverId === 'mystify') {
      const lines: MystLine[] = Array.from({ length: 18 }, () => {
        const x1 = Math.random() * canvas.width
        const y1 = Math.random() * canvas.height
        const x2 = Math.random() * canvas.width
        const y2 = Math.random() * canvas.height
        return {
          x1,
          y1,
          x2,
          y2,
          vx1: (Math.random() > 0.5 ? 1 : -1) * (2 + Math.random() * 2),
          vy1: (Math.random() > 0.5 ? 1 : -1) * (2 + Math.random() * 2),
          vx2: (Math.random() > 0.5 ? 1 : -1) * (2 + Math.random() * 2),
          vy2: (Math.random() > 0.5 ? 1 : -1) * (2 + Math.random() * 2),
        }
      })
      const colors = ['#ff0040', '#00c040', '#4080ff', '#ffff00', '#ff8000', '#c000ff']

      const bounce = (x: number, vx: number, max: number) => {
        let nx = x + vx
        let nv = vx
        if (nx <= 0 || nx >= max) {
          nv *= -1
          nx = Math.max(0, Math.min(max, nx))
        }
        return { x: nx, vx: nv }
      }

      const draw = () => {
        if (!running) return
        ctx.fillStyle = '#000000'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        lines.forEach((line, i) => {
          const p1 = bounce(line.x1, line.vx1, canvas.width)
          const p2 = bounce(line.y1, line.vy1, canvas.height)
          const p3 = bounce(line.x2, line.vx2, canvas.width)
          const p4 = bounce(line.y2, line.vy2, canvas.height)
          line.x1 = p1.x
          line.vx1 = p1.vx
          line.y1 = p2.x
          line.vy1 = p2.vx
          line.x2 = p3.x
          line.vx2 = p3.vx
          line.y2 = p4.x
          line.vy2 = p4.vx
          ctx.strokeStyle = colors[i % colors.length]
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(line.x1, line.y1)
          ctx.lineTo(line.x2, line.y2)
          ctx.stroke()
        })
        raf = requestAnimationFrame(draw)
      }
      draw()
    }

    return () => {
      running = false
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [saverId])

  useEffect(() => {
    const handleKeyDown = () => onDismiss()
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [onDismiss])

  return (
    <div
      className="w95-screensaver"
      role="presentation"
      onMouseMove={onDismiss}
      onMouseDown={onDismiss}
      onClick={onDismiss}
      tabIndex={-1}
    >
      <canvas ref={canvasRef} className="w95-screensaver__canvas" />
    </div>
  )
}