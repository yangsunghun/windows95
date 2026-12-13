import { useEffect, useMemo, useRef, useState } from 'react'
import { Win95Checkbox } from '../../components/win95-checkbox'
import { Win95PropertySheet } from '../../components/win95-property-sheet'
import { Win95Select } from '../../components/win95-select'
import { Win95UpDown } from '../../components/win95-updown'
import { useI18n } from '../../i18n/use-i18n'
import { DateTime } from '../../lib/clock'
import type { AppWindowProps } from '../types'
import { TimezoneMap } from './timezone-map'

type TabId = 'datetime' | 'timezone'

const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

const MONTHS_KO = [
  '1월',
  '2월',
  '3월',
  '4월',
  '5월',
  '6월',
  '7월',
  '8월',
  '9월',
  '10월',
  '11월',
  '12월',
] as const

const WEEKDAYS_EN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const
const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'] as const

const TIMEZONES = [
  { id: 'Asia/Seoul', labelEn: '(GMT+09:00) Seoul', labelKo: '(GMT+09:00) 서울' },
  { id: 'Asia/Tokyo', labelEn: '(GMT+09:00) Osaka, Sapporo, Tokyo', labelKo: '(GMT+09:00) 도쿄, 오사카, 삿포로' },
  { id: 'Asia/Shanghai', labelEn: '(GMT+08:00) Beijing, Chongqing, Hong Kong', labelKo: '(GMT+08:00) 베이징, 충칭, 홍콩' },
  { id: 'Asia/Singapore', labelEn: '(GMT+08:00) Kuala Lumpur, Singapore', labelKo: '(GMT+08:00) 쿠알라룸푸르, 싱가포르' },
  { id: 'Asia/Bangkok', labelEn: '(GMT+07:00) Bangkok, Hanoi, Jakarta', labelKo: '(GMT+07:00) 방콕, 하노이, 자카르타' },
  { id: 'Asia/Kolkata', labelEn: '(GMT+05:30) Chennai, Kolkata, Mumbai', labelKo: '(GMT+05:30) 첸나이, 콜카타, 뭄바이' },
  { id: 'Asia/Dubai', labelEn: '(GMT+04:00) Abu Dhabi, Muscat', labelKo: '(GMT+04:00) 아부다비, 무스카트' },
  { id: 'Europe/Moscow', labelEn: '(GMT+03:00) Moscow, St. Petersburg', labelKo: '(GMT+03:00) 모스크바, 상트페테르부르크' },
  { id: 'Europe/Helsinki', labelEn: '(GMT+02:00) Helsinki, Kyiv, Riga', labelKo: '(GMT+02:00) 헬싱키, 키예프, 리가' },
  { id: 'Europe/Berlin', labelEn: '(GMT+01:00) Amsterdam, Berlin, Rome', labelKo: '(GMT+01:00) 암스테르담, 베를린, 로마' },
  { id: 'UTC', labelEn: '(GMT) Greenwich Mean Time', labelKo: '(GMT) 그리니치 표준시' },
  { id: 'Europe/London', labelEn: '(GMT) Dublin, Edinburgh, London', labelKo: '(GMT) 더블린, 에든버러, 런던' },
  { id: 'Atlantic/Azores', labelEn: '(GMT-01:00) Azores', labelKo: '(GMT-01:00) 아조레스' },
  { id: 'America/Sao_Paulo', labelEn: '(GMT-03:00) Brasilia', labelKo: '(GMT-03:00) 브라질리아' },
  { id: 'America/Halifax', labelEn: '(GMT-04:00) Atlantic Time (Canada)', labelKo: '(GMT-04:00) 대서양 표준시 (캐나다)' },
  { id: 'America/New_York', labelEn: '(GMT-05:00) Eastern Time (US & Canada)', labelKo: '(GMT-05:00) 동부 표준시 (미국 및 캐나다)' },
  { id: 'America/Chicago', labelEn: '(GMT-06:00) Central Time (US & Canada)', labelKo: '(GMT-06:00) 중부 표준시 (미국 및 캐나다)' },
  { id: 'America/Denver', labelEn: '(GMT-07:00) Mountain Time (US & Canada)', labelKo: '(GMT-07:00) 산악 표준시 (미국 및 캐나다)' },
  { id: 'America/Los_Angeles', labelEn: '(GMT-08:00) Pacific Time (US & Canada)', labelKo: '(GMT-08:00) 태평양 표준시 (미국 및 캐나다)' },
  { id: 'America/Anchorage', labelEn: '(GMT-09:00) Alaska', labelKo: '(GMT-09:00) 알래스카' },
  { id: 'Pacific/Honolulu', labelEn: '(GMT-10:00) Hawaii', labelKo: '(GMT-10:00) 하와이' },
  { id: 'Australia/Sydney', labelEn: '(GMT+10:00) Canberra, Melbourne, Sydney', labelKo: '(GMT+10:00) 캔버라, 멜버른, 시드니' },
  { id: 'Pacific/Auckland', labelEn: '(GMT+12:00) Auckland, Wellington', labelKo: '(GMT+12:00) 오클랜드, 웰링턴' },
] as const

const CLOCK_SIZE = 122
const CLOCK_CENTER = 61
const TEAL: readonly [number, number, number] = [0, 128, 128]
const SHADOW: readonly [number, number, number] = [128, 128, 128]
const HIGHLIGHT: readonly [number, number, number] = [255, 255, 255]
const BLACK: readonly [number, number, number] = [0, 0, 0]

function paintWin95Clock(ctx: CanvasRenderingContext2D, date: Date) {
  const img = ctx.createImageData(CLOCK_SIZE, CLOCK_SIZE)
  const buf = img.data

  const plot = (x: number, y: number, c: readonly [number, number, number]) => {
    if (x < 0 || x >= CLOCK_SIZE || y < 0 || y >= CLOCK_SIZE) return
    const off = (y * CLOCK_SIZE + x) * 4
    buf[off] = c[0]
    buf[off + 1] = c[1]
    buf[off + 2] = c[2]
    buf[off + 3] = 255
  }

  const bresenham = (
    fx0: number,
    fy0: number,
    fx1: number,
    fy1: number,
    c: readonly [number, number, number],
  ) => {
    let x0 = Math.round(fx0)
    let y0 = Math.round(fy0)
    const x1 = Math.round(fx1)
    const y1 = Math.round(fy1)
    const dx = Math.abs(x1 - x0)
    const dy = -Math.abs(y1 - y0)
    const sx = x0 < x1 ? 1 : -1
    const sy = y0 < y1 ? 1 : -1
    let err = dx + dy
    while (true) {
      plot(x0, y0, c)
      if (x0 === x1 && y0 === y1) break
      const e2 = 2 * err
      if (e2 >= dy) {
        err += dy
        x0 += sx
      }
      if (e2 <= dx) {
        err += dx
        y0 += sy
      }
    }
  }

  const fillPoly = (
    pts: readonly [number, number][],
    c: readonly [number, number, number],
  ) => {
    let minY = CLOCK_SIZE
    let maxY = -1
    for (const [, py] of pts) {
      const ry = Math.round(py)
      if (ry < minY) minY = ry
      if (ry > maxY) maxY = ry
    }
    minY = Math.max(0, minY)
    maxY = Math.min(CLOCK_SIZE - 1, maxY)
    const n = pts.length
    for (let y = minY; y <= maxY; y += 1) {
      const xs: number[] = []
      for (let i = 0; i < n; i += 1) {
        const [x1, y1] = pts[i]
        const [x2, y2] = pts[(i + 1) % n]
        if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) {
          xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1))
        }
      }
      xs.sort((a, b) => a - b)
      for (let k = 0; k < xs.length - 1; k += 2) {
        const startX = Math.max(0, Math.round(xs[k]))
        const endX = Math.min(CLOCK_SIZE - 1, Math.round(xs[k + 1]))
        for (let x = startX; x <= endX; x += 1) {
          plot(x, y, c)
        }
      }
    }
    for (let i = 0; i < n; i += 1) {
      const [x1, y1] = pts[i]
      const [x2, y2] = pts[(i + 1) % n]
      bresenham(x1, y1, x2, y2, c)
    }
  }

  // 12 authentic Win95 TIMEDATE.CPL hour markers directly on dialog face
  for (let i = 0; i < 12; i += 1) {
    const ang = (i * 30 * Math.PI) / 180
    const tx = Math.round(CLOCK_CENTER + Math.sin(ang) * 50)
    const ty = Math.round(CLOCK_CENTER - Math.cos(ang) * 50)
    if (i % 3 === 0) {
      const x0 = tx - 3
      const y0 = ty - 3
      for (let yy = 0; yy < 6; yy += 1) {
        for (let xx = 0; xx < 6; xx += 1) {
          const isTopLeft = yy === 0 || xx === 0
          const isBotRight = yy === 5 || xx === 5
          plot(x0 + xx, y0 + yy, isTopLeft ? HIGHLIGHT : isBotRight ? SHADOW : TEAL)
        }
      }
      plot(x0 + 5, y0, SHADOW)
      plot(x0, y0 + 5, SHADOW)
    } else {
      plot(tx - 1, ty - 1, SHADOW)
      plot(tx, ty - 1, SHADOW)
      plot(tx - 1, ty, SHADOW)
      plot(tx, ty, HIGHLIGHT)
    }
  }

  const makeKite = (
    deg: number,
    tip: number,
    tail: number,
    halfWidth: number,
    ox: number,
    oy: number,
  ): [number, number][] => {
    const a = (deg * Math.PI) / 180
    const sinA = Math.sin(a)
    const cosA = Math.cos(a)
    const cx = CLOCK_CENTER + ox
    const cy = CLOCK_CENTER + oy
    return [
      [cx + sinA * tip, cy - cosA * tip],
      [cx + cosA * halfWidth, cy + sinA * halfWidth],
      [cx - sinA * tail, cy + cosA * tail],
      [cx - cosA * halfWidth, cy - sinA * halfWidth],
    ]
  }

  const sec = date.getSeconds()
  const min = date.getMinutes() + sec / 60
  const hour = (date.getHours() % 12) + min / 60

  const secDeg = sec * 6
  const minDeg = min * 6
  const hourDeg = hour * 30

  // Drop shadows (+2, +2)
  fillPoly(makeKite(hourDeg, 28, 7, 4.2, 2, 2), SHADOW)
  fillPoly(makeKite(minDeg, 42, 8, 3.2, 2, 2), SHADOW)

  // Teal diamond hands
  fillPoly(makeKite(hourDeg, 28, 7, 4.2, 0, 0), TEAL)
  fillPoly(makeKite(minDeg, 42, 8, 3.2, 0, 0), TEAL)

  // Crisp 1px second hand
  const sa = (secDeg * Math.PI) / 180
  bresenham(
    CLOCK_CENTER,
    CLOCK_CENTER,
    CLOCK_CENTER + Math.sin(sa) * 43,
    CLOCK_CENTER - Math.cos(sa) * 43,
    BLACK,
  )

  ctx.putImageData(img, 0, 0)
}

function AnalogClock({ date }: { date: Date }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    paintWin95Clock(ctx, date)
  }, [date])

  return (
    <canvas
      ref={canvasRef}
      width={CLOCK_SIZE}
      height={CLOCK_SIZE}
      className="w95-dt-clock"
      aria-hidden="true"
    />
  )
}

export function DateTimeApp({ close }: AppWindowProps) {
  const { locale, t } = useI18n()
  const [tab, setTab] = useState<TabId>('datetime')
  const [now, setNow] = useState(() => DateTime.now())
  const [viewYear, setViewYear] = useState(() => DateTime.now().getFullYear())
  const [viewMonth, setViewMonth] = useState(() => DateTime.now().getMonth())
  const [selectedDay, setSelectedDay] = useState(() => DateTime.now().getDate())
  const [timezone, setTimezone] = useState<string>('Asia/Seoul')
  const [autoDst, setAutoDst] = useState(true)

  useEffect(() => {
    const id = window.setInterval(() => setNow(DateTime.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay()
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const cells: (number | null)[] = []
    for (let i = 0; i < firstDay; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) cells.push(d)
    while (cells.length < 42) cells.push(null)
    return cells
  }, [viewYear, viewMonth])

  const months = locale === 'ko' ? MONTHS_KO : MONTHS_EN
  const weekdays = locale === 'ko' ? WEEKDAYS_KO : WEEKDAYS_EN

  const digitalTime = now.toLocaleTimeString(locale === 'ko' ? 'ko-KR' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  return (
    <Win95PropertySheet
      tabs={[
        { id: 'datetime', label: t('dt.tabDateTime') },
        { id: 'timezone', label: t('dt.tabTimeZone') },
      ]}
      activeTab={tab}
      onTabChange={setTab}
      className="w95-dt"
      sheetClassName="w95-dt__sheet"
      bodyClassName="w95-dt__panel"
      actionsClassName="w95-dt__footer"
      onOk={close}
      onCancel={close}
      onApply={() => {
        setViewYear(now.getFullYear())
        setViewMonth(now.getMonth())
        setSelectedDay(now.getDate())
      }}
    >
      {tab === 'datetime' ? (
        <div className="w95-dt__grid">
          <fieldset className="w95-fieldset w95-dt__group">
            <legend>{t('dt.date')}</legend>
            <div className="w95-dt__controls">
              <Win95Select
                aria-label={locale === 'ko' ? '월' : 'Month'}
                className="w95-dt__month"
                width="100%"
                value={String(viewMonth)}
                options={months.map((label, idx) => ({
                  value: String(idx),
                  label,
                }))}
                onChange={(next) => setViewMonth(Number(next))}
              />
              <div className="w95-dt__year-wrap">
                <Win95UpDown
                  aria-label={locale === 'ko' ? '연도' : 'Year'}
                  increaseLabel={locale === 'ko' ? '연도 늘리기' : 'Increase year'}
                  decreaseLabel={locale === 'ko' ? '연도 줄이기' : 'Decrease year'}
                  className="w95-dt__year-updown"
                  inputClassName="w95-dt__year"
                  readOnly={false}
                  value={viewYear}
                  canIncrement={viewYear < 2099}
                  canDecrement={viewYear > 1980}
                  onIncrement={() => setViewYear((y) => Math.min(2099, y + 1))}
                  onDecrement={() => setViewYear((y) => Math.max(1980, y - 1))}
                  onChangeText={(raw) => {
                    const next = Number.parseInt(raw, 10)
                    if (Number.isFinite(next) && next >= 1980 && next <= 2099) {
                      setViewYear(next)
                    }
                  }}
                />
              </div>
            </div>

            <div className="w95-dt__calendar w95-bevel-in">
              <div className="w95-dt__cal-head">
                {weekdays.map((wd, i) => (
                  <span key={i}>{wd}</span>
                ))}
              </div>
              <div className="w95-dt__cal-days">
                {calendarCells.map((day, idx) =>
                  day === null ? (
                    <span key={idx} className="w95-dt__day w95-dt__day--empty" />
                  ) : (
                    <button
                      key={idx}
                      type="button"
                      className={`w95-dt__day${day === selectedDay ? ' w95-dt__day--selected' : ''}`}
                      onClick={() => setSelectedDay(day)}
                    >
                      {day}
                    </button>
                  ),
                )}
              </div>
            </div>
          </fieldset>

          <fieldset className="w95-fieldset w95-dt__group">
            <legend>{t('dt.time')}</legend>
            <div className="w95-dt__clock-wrap">
              <AnalogClock date={now} />
              <div className="w95-dt__digital w95-bevel-in">{digitalTime}</div>
            </div>
          </fieldset>
        </div>
      ) : (
        <div className="w95-dt__tz">
          <Win95Select
            aria-label={t('dt.tabTimeZone')}
            className="w95-dt__tz-select"
            width="100%"
            value={timezone}
            options={TIMEZONES.map((tz) => ({
              value: tz.id,
              label: locale === 'ko' ? tz.labelKo : tz.labelEn,
            }))}
            onChange={setTimezone}
          />

          <div className="w95-dt__map w95-bevel-in">
            <TimezoneMap timeZoneId={timezone} />
          </div>

          <Win95Checkbox
            className="w95-dt__dst"
            checked={autoDst}
            onChange={setAutoDst}
          >
            {t('dt.autoDst')}
          </Win95Checkbox>
        </div>
      )}
    </Win95PropertySheet>
  )
}
