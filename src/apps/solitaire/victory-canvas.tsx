import { useEffect, useRef } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { CARD_HEIGHT, CARD_WIDTH, drawCardOnCanvas } from './card-canvas'
import type { Card } from './engine'

type Props = {
  foundations: [Card[], Card[], Card[], Card[]]
  foundationRects: Array<{ x: number; y: number }>
  onDismiss: () => void
}

type BouncingCard = {
  card: Card
  x: number
  y: number
  vx: number
  vy: number
}

/**
 * Classic Windows 95 Solitaire victory cascade:
 * cards launch from the 4 foundation piles from King down to Ace and bounce
 * across the green felt leaving crisp persistent trails without clearing the canvas.
 */
export function SolitaireVictoryCanvas({ foundations, foundationRects, onDismiss }: Props) {
  const { t } = useI18n()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const syncSize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const width = parent.clientWidth
      const height = parent.clientHeight
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        ctx.fillStyle = '#008000'
        ctx.fillRect(0, 0, width, height)
      }
    }

    syncSize()

    // Build launch queue: King down to Ace interleaved across the 4 piles
    const queue: Array<{ card: Card; originX: number; originY: number }> = []
    for (let rankIdx = 12; rankIdx >= 0; rankIdx--) {
      for (let pileIdx = 0; pileIdx < 4; pileIdx++) {
        const card = foundations[pileIdx][rankIdx]
        if (!card) continue
        const origin = foundationRects[pileIdx] ?? {
          x: 260 + pileIdx * (CARD_WIDTH + 12),
          y: 14,
        }
        queue.push({ card, originX: origin.x, originY: origin.y })
      }
    }

    // Paint initial static foundation tops so the board looks continuous
    for (let i = 0; i < 4; i++) {
      const top = foundations[i][foundations[i].length - 1]
      const origin = foundationRects[i] ?? { x: 260 + i * (CARD_WIDTH + 12), y: 14 }
      if (top) drawCardOnCanvas(ctx, top, origin.x, origin.y)
    }

    let active: BouncingCard | null = null
    let queueIndex = 0
    let rafId = 0

    const launchNext = () => {
      if (queue.length === 0) return
      const item = queue[queueIndex % queue.length]
      queueIndex++
      const dir = Math.random() < 0.5 ? -1 : 1
      const speedX = (2.6 + Math.random() * 4.2) * dir
      const speedY = -(2.5 + Math.random() * 5.5)
      active = {
        card: item.card,
        x: item.originX,
        y: item.originY,
        vx: speedX,
        vy: speedY,
      }
    }

    launchNext()

    const tick = () => {
      if (!active) launchNext()
      if (active) {
        active.x += active.vx
        active.y += active.vy
        active.vy += 0.52

        const floorY = canvas.height - CARD_HEIGHT
        if (active.y >= floorY) {
          active.y = floorY
          active.vy = -Math.abs(active.vy) * 0.8
          if (Math.abs(active.vy) < 1.8) {
            active.vy = -4.2
          }
        }

        drawCardOnCanvas(ctx, active.card, active.x, active.y)

        if (active.x < -CARD_WIDTH || active.x > canvas.width + 4) {
          active = null
        }
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    const handleKey = () => onDismiss()
    window.addEventListener('keydown', handleKey)
    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('keydown', handleKey)
    }
  }, [foundations, foundationRects, onDismiss])

  return (
    <div
      className="w95-sol-victory"
      onClick={onDismiss}
      role="button"
      tabIndex={0}
      aria-label={t('solitaire.victoryHint')}
    >
      <canvas ref={canvasRef} className="w95-sol-victory__canvas" />
      <div className="w95-sol-victory__banner w95-bevel-out">
        <span>{t('solitaire.victoryTitle')}</span>
        <span className="w95-sol-victory__hint">{t('solitaire.victoryHint')}</span>
      </div>
    </div>
  )
}
