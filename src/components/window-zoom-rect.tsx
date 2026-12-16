import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

export type ZoomRectBox = {
  x: number
  y: number
  width: number
  height: number
}

export type WindowZoomAnimation = {
  id: number
  from: ZoomRectBox
  to: ZoomRectBox
  title: string
  iconSrc?: string
  active: boolean
}

const DURATION_MS = 185

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function interpolateRect(from: ZoomRectBox, to: ZoomRectBox, t: number): ZoomRectBox {
  return {
    x: Math.round(lerp(from.x, to.x, t)),
    y: Math.round(lerp(from.y, to.y, t)),
    width: Math.max(24, Math.round(lerp(from.width, to.width, t))),
    height: Math.max(16, Math.round(lerp(from.height, to.height, t))),
  }
}

function ZoomCaptionItem({
  animation,
  onComplete,
}: {
  animation: WindowZoomAnimation
  onComplete: (id: number) => void
}) {
  const [rect, setRect] = useState<ZoomRectBox>(animation.from)

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion) {
      onComplete(animation.id)
      return
    }

    let rafId = 0
    const start = performance.now()

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / DURATION_MS)
      setRect(interpolateRect(animation.from, animation.to, progress))

      if (progress >= 1) {
        onComplete(animation.id)
        return
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(rafId)
    }
  }, [animation, onComplete])

  return (
    <div
      className={`w95-zoom-caption${animation.active ? '' : ' w95-zoom-caption--inactive'}`}
      style={{
        left: rect.x,
        top: rect.y,
        width: rect.width,
        height: rect.height,
      }}
      aria-hidden="true"
    >
      {animation.iconSrc ? (
        <img className="w95-zoom-caption__icon" src={animation.iconSrc} alt="" draggable={false} />
      ) : null}
      <span className="w95-zoom-caption__title">{animation.title}</span>
    </div>
  )
}

export function WindowZoomRectLayer({
  animations,
  onComplete,
}: {
  animations: readonly WindowZoomAnimation[]
  onComplete: (id: number) => void
}) {
  if (animations.length === 0) return null

  return createPortal(
    <>
      {animations.map((animation) => (
        <ZoomCaptionItem key={animation.id} animation={animation} onComplete={onComplete} />
      ))}
    </>,
    document.body,
  )
}
