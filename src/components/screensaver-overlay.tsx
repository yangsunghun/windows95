import { useEffect, useRef, type MouseEvent } from 'react'
import { runScreensaverCanvas } from '../lib/screensaver-engine'
import type { ScreensaverId } from '../theme/display-settings'

type Props = {
  saverId: ScreensaverId
  onDismiss: () => void
}

export function ScreensaverOverlay({ saverId, onDismiss }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const openedAtRef = useRef<number>(0)
  const originRef = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    openedAtRef.current = performance.now()
    originRef.current = null
  }, [saverId])

  useEffect(() => {
    if (saverId === 'none') return
    const canvas = canvasRef.current
    if (!canvas) return

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const stop = runScreensaverCanvas(canvas, saverId, { isMini: false })

    return () => {
      stop()
      window.removeEventListener('resize', resize)
    }
  }, [saverId])

  useEffect(() => {
    const handleKeyDown = () => {
      if (performance.now() - openedAtRef.current < 250) return
      onDismiss()
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [onDismiss])

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (performance.now() - openedAtRef.current < 350) return
    if (!originRef.current) {
      originRef.current = { x: event.clientX, y: event.clientY }
      return
    }
    const dist = Math.hypot(
      event.clientX - originRef.current.x,
      event.clientY - originRef.current.y,
    )
    if (dist > 14) {
      onDismiss()
    }
  }

  return (
    <div
      className="w95-screensaver"
      role="presentation"
      style={{ cursor: 'none' }}
      onMouseMove={handleMouseMove}
      onMouseDown={onDismiss}
      onClick={onDismiss}
      tabIndex={-1}
    >
      <canvas key={saverId} ref={canvasRef} className="w95-screensaver__canvas" />
    </div>
  )
}
