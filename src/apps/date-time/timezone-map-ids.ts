/** Win95 timedate.cpl MapID palette indices (sea, land) per zone — registry MapID pairs. */

export type ZoneMapId = { readonly sea: number; readonly land: number }

export const TIMEZONE_MAP_IDS: Record<string, ZoneMapId> = {
  'Asia/Seoul': { sea: 18, land: 19 },
  'Asia/Tokyo': { sea: 18, land: 19 },
  'Asia/Shanghai': { sea: 16, land: 75 },
  'Asia/Singapore': { sea: 16, land: 17 },
  'Asia/Bangkok': { sea: 14, land: 15 },
  'Asia/Kolkata': { sea: 73, land: 74 },
  'Asia/Dubai': { sea: 12, land: 13 },
  'Europe/Moscow': { sea: 10, land: 11 },
  'Europe/Helsinki': { sea: 8, land: 9 },
  'Europe/Berlin': { sea: 6, land: 7 },
  UTC: { sea: 0, land: 1 },
  'Europe/London': { sea: 0, land: 1 },
  'Atlantic/Azores': { sea: 46, land: 47 },
  'America/Sao_Paulo': { sea: 42, land: 43 },
  'America/Halifax': { sea: 40, land: 41 },
  'America/New_York': { sea: 38, land: 39 },
  'America/Chicago': { sea: 36, land: 37 },
  'America/Denver': { sea: 34, land: 35 },
  'America/Los_Angeles': { sea: 32, land: 33 },
  'America/Anchorage': { sea: 30, land: 31 },
  'Pacific/Honolulu': { sea: 28, land: 29 },
  'Australia/Sydney': { sea: 20, land: 21 },
  'Pacific/Auckland': { sea: 78, land: 79 },
}

export function getTimezoneMapId(timeZoneId: string): ZoneMapId {
  return TIMEZONE_MAP_IDS[timeZoneId] ?? { sea: 0, land: 1 }
}