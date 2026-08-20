import type { FieldSettings } from '../../../forms/types'
import { formatIsoForDisplay, isDateInRange } from './dateField'

export {
  WEEK_START_OPTIONS,
  formatIsoForDisplay,
  isCustomDateFormat,
  isDateInRange,
  resolveDateFormat,
  resolveFirstDayOfWeek,
  resolveMaxDate,
  resolveMinDate,
} from './dateField'

export { DATETIME_DATE_FORMAT_OPTIONS } from './dateTimeField'

export const DEFAULT_DATE_RANGE_LABEL = 'Date'
export const DEFAULT_START_PLACEHOLDER = 'Date de début'
export const DEFAULT_END_PLACEHOLDER = 'Date de fin'

export function resolveStartPlaceholder(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.startPlaceholder?.trim() || DEFAULT_START_PLACEHOLDER
}

export function resolveEndPlaceholder(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.endPlaceholder?.trim() || DEFAULT_END_PLACEHOLDER
}

export function resolveDefaultStartDate(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.defaultStartDate?.trim() || ''
}

export function resolveDefaultEndDate(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.defaultEndDate?.trim() || ''
}

/** Parse `YYYY-MM-DD|YYYY-MM-DD` (ou séparateurs /, –, —). */
export function parseDateRangeValue(raw: string | null | undefined): {
  start: string
  end: string
} | null {
  if (!raw?.trim()) return null
  const value = raw.trim()
  const match = value.match(
    /^(\d{4}-\d{2}-\d{2})\s*(?:\||\/|–|—|\s-\s)\s*(\d{4}-\d{2}-\d{2})$/,
  )
  if (!match) return null
  return { start: match[1]!, end: match[2]! }
}

export function serializeDateRangeValue(start: string, end: string): string {
  const s = start.trim()
  const e = end.trim()
  if (!s && !e) return ''
  if (!s || !e) return s || e
  return `${s}|${e}`
}

export function formatDateRangeForDisplay(
  raw: string | null | undefined,
  settings: FieldSettings | null | undefined,
): { start: string; end: string } | null {
  const parsed = parseDateRangeValue(raw)
  if (!parsed) return null
  return {
    start: formatIsoForDisplay(parsed.start, settings),
    end: formatIsoForDisplay(parsed.end, settings),
  }
}

export function isValidDateRangeOrder(startIso: string, endIso: string): boolean {
  if (!startIso || !endIso) return true
  return startIso <= endIso
}

export function isDateRangePartInBounds(
  iso: string,
  settings: FieldSettings | null | undefined,
): boolean {
  return isDateInRange(iso, settings)
}
