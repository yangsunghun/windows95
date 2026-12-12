import { useEffect, useRef } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { CARD_HEIGHT, CARD_WIDTH, drawCardOnCanvas, loadCardSheet } from './card-canvas'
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
 * Authentic Windows 95 Solitaire victory cascade:
 * draws the exact 71×96 cards.dll bitmaps launching from King down to Ace
 * across the 4 foundation piles, leaving crisp 1:1 non-antialiased trails.
 */
export function SolitaireVictoryCanvas({ foundations, foundationRects, onDismiss }: Props) {
  const { t } = useI18n()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false

    let disposed = false
    let rafId = 0

    const handleKey = () => onDismiss()
    window.addEventListener('keydown', handleKey)

    void loadCardSheet()
      .then((sheetImg) => {
        if (disposed) return

        const parent = canvas.parentElement
        if (parent) {
          const width = parent.clientWidth
          const height = parent.clientHeight
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width
            canvas.height = height
          }
        }

        ctx.imageSmoothingEnabled = false
        ctx.fillStyle = '#008000'
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        const pileCounts = foundations.map((p) => p.length)
        const getOrigin = (pileIdx: number) =>
          foundationRects[pileIdx] ?? {
            x: 260 + pileIdx * (CARD_WIDTH + 12),
            y: 12,
          }

        // Paint initial static foundation top cards so the transition is seamless
        for (let i = 0; i < 4; i++) {
          const top = foundations[i][foundations[i].length - 1]
          const origin = getOrigin(i)
          if (top) {
            drawCardOnCanvas(ctx, top, origin.x, origin.y, sheetImg)
          }
        }

        // Build launch queue: King down to Ace interleaved across the 4 piles
        const queue: Array<{ card: Card; pileIdx: number; originX: number; originY: number }> = []
        for (let rankIdx = 12; rankIdx >= 0; rankIdx--) {
          for (let pileIdx = 0; pileIdx < 4; pileIdx++) {
            const card = foundations[pileIdx][rankIdx]
            if (!card) continue
            const origin = getOrigin(pileIdx)
            queue.push({ card, pileIdx, originX: origin.x, originY: origin.y })
          }
        }

        let active: BouncingCard | null = null
        let queueIndex = 0

        const launchNext = () => {
          if (queue.length === 0) return
          const item = queue[queueIndex % queue.length]
          queueIndex++

          if (queueIndex <= queue.length) {
            pileCounts[item.pileIdx] = Math.max(0, pileCounts[item.pileIdx] - 1)
            const nextRemaining = pileCounts[item.pileIdx]
            if (nextRemaining > 0) {
              const below = foundations[item.pileIdx][nextRemaining - 1]
              if (below) {
                drawCardOnCanvas(ctx, below, item.originX, item.originY, sheetImg)
              }
            }
          }

          const dir = Math.random() < 0.5 ? -1 : 1
          const speedX = (2.8 + Math.random() * 4.4) * dir
          const speedY = -(2.2 + Math.random() * 5.8)
          active = {
            card: item.card,
            x: item.originX,
            y: item.originY,
            vx: speedX,
            vy: speedY,
          }
        }

        launchNext()

        let lastTime = 0
        const tick = (now: number) => {
          if (disposed) return
          if (now - lastTime >= 16) {
            lastTime = now
            if (!active) launchNext()
            if (active) {
              active.x += active.vx
              active.y += active.vy
              active.vy += 0.55

              const floorY = canvas.height - CARD_HEIGHT
              if (active.y >= floorY) {
                active.y = floorY
                active.vy = -Math.abs(active.vy) * 0.8
                if (Math.abs(active.vy) < 1.8) {
                  active.vy = -4.2
                }
              }

              drawCardOnCanvas(ctx, active.card, active.x, active.y, sheetImg)

              if (active.x < -CARD_WIDTH - 4 || active.x > canvas.width + 4) {
                active = null
              }
            }
          }

          rafId = window.requestAnimationFrame(tick)
        }

        rafId = window.requestAnimationFrame(tick)
      })
      .catch(() => {})

    return () => {
      disposed = true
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
    </div>
  )
}
