import type { FieldSettings } from '../../../forms/types'
import { formatIsoForDisplay, type DateFormatPreset } from './dateField'

export {
  DATE_FORMAT_OPTIONS,
  WEEK_START_OPTIONS,
  formatIsoForDisplay,
  isCustomDateFormat,
  isDateInRange,
  resolveDateFormat,
  resolveDateFormatPlaceholder,
  resolveFirstDayOfWeek,
  resolveMaxDate,
  resolveMinDate,
} from './dateField'

export const DEFAULT_DATETIME_LABEL = 'Date'
export const DEFAULT_TIME_STEP_MINUTES = 15

export type TimeFormatPreset = 'h:mm A' | 'HH:mm' | 'custom'

export const TIME_FORMAT_OPTIONS: Array<{ value: TimeFormatPreset; label: string }> = [
  { value: 'h:mm A', label: 'h:mm A' },
  { value: 'HH:mm', label: 'HH:mm' },
]

/** Formats date étendus (Fillout date+heure). */
export const DATETIME_DATE_FORMAT_OPTIONS: Array<{ value: DateFormatPreset; label: string }> = [
  { value: 'DD/MM/YYYY', label: 'JJ/MM/AAAA' },
  { value: 'MM/DD/YYYY', label: 'MM/JJ/AAAA' },
  { value: 'YYYY/MM/DD', label: 'AAAA/MM/JJ' },
  { value: 'DD.MM.YYYY', label: 'JJ.MM.AAAA' },
  { value: 'YYYY-MM-DD', label: 'AAAA-MM-JJ' },
  { value: 'MMM D, YYYY', label: 'MMM D, AAAA' },
  { value: 'MMMM D, YYYY', label: 'MMMM D, AAAA' },
]

export function resolveTimeFormat(
  settings: FieldSettings | null | undefined,
): TimeFormatPreset {
  const raw = settings?.timeFormat
  if (raw === 'HH:mm' || raw === 'custom') return raw
  if (settings?.timeFormatCustom === true) return 'custom'
  return 'h:mm A'
}

export function isCustomTimeFormat(settings: FieldSettings | null | undefined): boolean {
  return resolveTimeFormat(settings) === 'custom'
}

export function resolveTimeStepMinutes(
  settings: FieldSettings | null | undefined,
): number {
  const raw = settings?.timeStepMinutes
  if (typeof raw === 'number' && raw > 0) return Math.min(60, Math.max(1, Math.round(raw)))
  return DEFAULT_TIME_STEP_MINUTES
}

export function resolveMinTime(settings: FieldSettings | null | undefined): string | null {
  return settings?.minTime?.trim() || null
}

export function resolveMaxTime(settings: FieldSettings | null | undefined): string | null {
  return settings?.maxTime?.trim() || null
}

/** Parse `YYYY-MM-DDTHH:mm` ou `YYYY-MM-DD HH:mm` / `YYYY-MM-DD h:mm AM`. */
export function parseDateTimeValue(raw: string | null | undefined): {
  date: string
  time: string
} | null {
  if (!raw?.trim()) return null
  const value = raw.trim()
  const isoMatch = value.match(/^(\d{4}-\d{2}-\d{2})[T\s](\d{1,2}):(\d{2})/)
  if (isoMatch) {
    const hour = isoMatch[2]!.padStart(2, '0')
    const minute = isoMatch[3]!.padStart(2, '0')
    return { date: isoMatch[1]!, time: `${hour}:${minute}` }
  }
  const ampm = value.match(
    /^(\d{4}-\d{2}-\d{2})\s+(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)$/,
  )
  if (ampm) {
    let hour = Number(ampm[2])
    const minute = ampm[3]!.padStart(2, '0')
    const meridiem = ampm[4]!.toUpperCase()
    if (meridiem === 'PM' && hour < 12) hour += 12
    if (meridiem === 'AM' && hour === 12) hour = 0
    return {
      date: ampm[1]!,
      time: `${String(hour).padStart(2, '0')}:${minute}`,
    }
  }
  return null
}

export function serializeDateTimeValue(date: string, time: string): string {
  const d = date.trim()
  const t = time.trim()
  if (!d || !t) return ''
  return `${d}T${t}`
}

export function toDatetimeLocalValue(raw: string | null | undefined): string {
  const parsed = parseDateTimeValue(raw)
  if (!parsed) return ''
  return `${parsed.date}T${parsed.time}`
}

export function formatTimeForDisplay(
  timeHHMM: string,
  settings: FieldSettings | null | undefined,
): string {
  const [hRaw, mRaw] = timeHHMM.split(':')
  if (hRaw == null || mRaw == null) return timeHHMM
  const hour = Number(hRaw)
  const minute = mRaw.padStart(2, '0')
  if (!Number.isFinite(hour)) return timeHHMM
  const format = resolveTimeFormat(settings)
  if (format === 'HH:mm') {
    return `${String(hour).padStart(2, '0')}:${minute}`
  }
  if (format === 'custom') {
    return settings?.customTimeFormat?.trim() || `${hour}:${minute}`
  }
  const meridiem = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return `${hour12}:${minute} ${meridiem}`
}

export function formatDateTimeForDisplay(
  raw: string | null | undefined,
  settings: FieldSettings | null | undefined,
): string {
  const parsed = parseDateTimeValue(raw)
  if (!parsed) return raw?.trim() || ''
  const datePart = formatIsoForDisplay(parsed.date, settings)
  const timePart = formatTimeForDisplay(parsed.time, settings)
  return `${datePart} ${timePart}`.trim()
}

export function normalizeTimeToHHMM(raw: string): string | null {
  const value = raw.trim()
  if (!value) return null
  const twentyFour = value.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
  if (twentyFour) {
    const h = Number(twentyFour[1])
    const m = Number(twentyFour[2])
    if (h < 0 || h > 23 || m < 0 || m > 59) return null
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  }
  const ampm = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)$/)
  if (ampm) {
    let h = Number(ampm[1])
    const m = Number(ampm[2])
    const meridiem = ampm[3]!.toUpperCase()
    if (h < 1 || h > 12 || m < 0 || m > 59) return null
    if (meridiem === 'PM' && h < 12) h += 12
    if (meridiem === 'AM' && h === 12) h = 0
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  }
  // "3pm"
  const short = value.match(/^(\d{1,2})\s*(am|pm)$/i)
  if (short) {
    let h = Number(short[1])
    const meridiem = short[2]!.toUpperCase()
    if (h < 1 || h > 12) return null
    if (meridiem === 'PM' && h < 12) h += 12
    if (meridiem === 'AM' && h === 12) h = 0
    return `${String(h).padStart(2, '0')}:00`
  }
  return null
}

export function isTimeInRange(
  timeHHMM: string,
  settings: FieldSettings | null | undefined,
): boolean {
  const minRaw = resolveMinTime(settings)
  const maxRaw = resolveMaxTime(settings)
  const min = minRaw ? normalizeTimeToHHMM(minRaw) : null
  const max = maxRaw ? normalizeTimeToHHMM(maxRaw) : null
  if (min && timeHHMM < min) return false
  if (max && timeHHMM > max) return false
  return true
}

export function buildTimeOptions(stepMinutes: number): string[] {
  const step = Math.max(1, Math.min(60, stepMinutes))
  const options: string[] = []
  for (let minutes = 0; minutes < 24 * 60; minutes += step) {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    options.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
  }
  return options
}
