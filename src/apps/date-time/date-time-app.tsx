import { useEffect, useMemo, useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Select } from '../../components/win95-select'
import { Win95Tab, Win95TabBody, Win95Tabs } from '../../components/win95-tabs'
import { useI18n } from '../../i18n/use-i18n'
import { DateTime } from '../../lib/clock'
import type { AppWindowProps } from '../types'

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

function AnalogClock({ date }: { date: Date }) {
  const sec = date.getSeconds()
  const min = date.getMinutes() + sec / 60
  const hour = (date.getHours() % 12) + min / 60

  const secDeg = sec * 6
  const minDeg = min * 6
  const hourDeg = hour * 30

  return (
    <svg width="118" height="118" viewBox="0 0 118 118" className="w95-dt-clock" aria-hidden="true">
      <circle cx="59" cy="59" r="54" fill="#c0c0c0" stroke="#808080" strokeWidth="1" />
      <circle cx="59" cy="59" r="52" fill="#c0c0c0" stroke="#ffffff" strokeWidth="1" />

      {Array.from({ length: 12 }, (_, idx) => {
        const angle = (idx * 30 * Math.PI) / 180
        const isMajor = idx % 3 === 0
        const r = 44
        const cx = 59 + Math.sin(angle) * r
        const cy = 59 - Math.cos(angle) * r
        return isMajor ? (
          <rect
            key={idx}
            x={cx - 2.5}
            y={cy - 2.5}
            width="5"
            height="5"
            fill="#008080"
            stroke="#000000"
            strokeWidth="0.8"
          />
        ) : (
          <rect key={idx} x={cx - 1.2} y={cy - 1.2} width="2.4" height="2.4" fill="#808080" />
        )
      })}

      {/* Hour hand */}
      <line
        x1="59"
        y1="59"
        x2={59 + Math.sin((hourDeg * Math.PI) / 180) * 26}
        y2={59 - Math.cos((hourDeg * Math.PI) / 180) * 26}
        stroke="#008080"
        strokeWidth="3.5"
        strokeLinecap="square"
      />

      {/* Minute hand */}
      <line
        x1="59"
        y1="59"
        x2={59 + Math.sin((minDeg * Math.PI) / 180) * 36}
        y2={59 - Math.cos((minDeg * Math.PI) / 180) * 36}
        stroke="#008080"
        strokeWidth="2.2"
        strokeLinecap="square"
      />

      {/* Second hand */}
      <line
        x1="59"
        y1="59"
        x2={59 + Math.sin((secDeg * Math.PI) / 180) * 40}
        y2={59 - Math.cos((secDeg * Math.PI) / 180) * 40}
        stroke="#000000"
        strokeWidth="1"
      />

      <circle cx="59" cy="59" r="3" fill="#000000" />
    </svg>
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
    <div className="w95-dt">
      <div className="w95-dt__sheet w95-prop-sheet">
        <Win95Tabs value={tab} onChange={setTab}>
          <Win95Tab value="datetime">{t('dt.tabDateTime')}</Win95Tab>
          <Win95Tab value="timezone">{t('dt.tabTimeZone')}</Win95Tab>
        </Win95Tabs>

        <Win95TabBody className="w95-dt__panel">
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
                    <input
                      type="number"
                      aria-label="Year"
                      className="w95-input w95-bevel-in w95-dt__year"
                      value={viewYear}
                      min={1980}
                      max={2099}
                      onChange={(e) => {
                        const next = Number(e.target.value)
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

              <div className="w95-dt__map w95-bevel-in" aria-hidden="true">
                <svg viewBox="0 0 320 120" width="100%" height="120" shapeRendering="crispEdges">
                  <rect width="320" height="120" fill="#000080" />
                  <path
                    d="M20,25 L68,20 L76,42 L58,56 L42,50 L28,42 Z M66,58 L92,66 L84,104 L68,96 L62,74 Z M136,24 L172,22 L176,46 L154,50 L138,40 Z M142,52 L174,54 L170,92 L150,96 L138,72 Z M178,24 L256,22 L272,48 L244,64 L214,62 L182,48 Z M246,72 L286,76 L282,98 L250,96 Z"
                    fill="#008000"
                  />
                  <rect x="236" y="0" width="18" height="120" fill="rgba(255,255,0,0.22)" />
                </svg>
              </div>

              <label className="w95-dt__dst">
                <input
                  type="checkbox"
                  checked={autoDst}
                  onChange={(e) => setAutoDst(e.target.checked)}
                />
                <span>{t('dt.autoDst')}</span>
              </label>
            </div>
          )}
        </Win95TabBody>
      </div>

      <div className="w95-dt__footer">
        <Win95Button className="w95-btn--default" onClick={close}>
          {t('common.ok')}
        </Win95Button>
        <Win95Button onClick={close}>{t('common.cancel')}</Win95Button>
        <Win95Button
          onClick={() => {
            setViewYear(now.getFullYear())
            setViewMonth(now.getMonth())
            setSelectedDay(now.getDate())
          }}
        >
          {t('common.apply')}
        </Win95Button>
      </div>
    </div>
  )
}
