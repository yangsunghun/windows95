import { useEffect, useRef } from 'react'
import { getTimezoneMapId } from './timezone-map-ids'
import { loadIndexMap, MAP_H, MAP_W, paintTimezoneMap } from './timezone-map-render'

export function TimezoneMap({ timeZoneId }: { timeZoneId: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let cancelled = false
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const selected = getTimezoneMapId(timeZoneId)

    void loadIndexMap().then((map) => {
      if (cancelled) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.imageSmoothingEnabled = false
      paintTimezoneMap(ctx, map, selected)
    })

    return () => {
      cancelled = true
    }
  }, [timeZoneId])

  return (
    <canvas
      ref={canvasRef}
      className="w95-dt__world-map"
      width={MAP_W}
      height={MAP_H}
      role="img"
      aria-hidden
    />
  )
}