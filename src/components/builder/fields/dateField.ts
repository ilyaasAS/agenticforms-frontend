import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_DATE_LABEL = 'Date'
export const DEFAULT_DATE_FORMAT = 'MM/DD/YYYY'

export type DateFormatPreset =
  | 'MM/DD/YYYY'
  | 'DD/MM/YYYY'
  | 'YYYY-MM-DD'
  | 'YYYY/MM/DD'
  | 'DD.MM.YYYY'
  | 'MMM D, YYYY'
  | 'MMMM D, YYYY'
  | 'custom'

export type WeekStartDay =
  | 'sunday'
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'

export const DATE_FORMAT_OPTIONS: Array<{ value: DateFormatPreset; label: string }> = [
  { value: 'MM/DD/YYYY', label: 'MM/JJ/AAAA' },
  { value: 'DD/MM/YYYY', label: 'JJ/MM/AAAA' },
  { value: 'YYYY-MM-DD', label: 'AAAA-MM-JJ' },
]

export const WEEK_START_OPTIONS: Array<{ value: WeekStartDay; label: string }> = [
  { value: 'sunday', label: 'Dimanche' },
  { value: 'monday', label: 'Lundi' },
  { value: 'tuesday', label: 'Mardi' },
  { value: 'wednesday', label: 'Mercredi' },
  { value: 'thursday', label: 'Jeudi' },
  { value: 'friday', label: 'Vendredi' },
  { value: 'saturday', label: 'Samedi' },
]

export function resolveDateFormat(
  settings: FieldSettings | null | undefined,
): DateFormatPreset {
  const raw = settings?.dateFormat
  if (
    raw === 'DD/MM/YYYY' ||
    raw === 'YYYY-MM-DD' ||
    raw === 'YYYY/MM/DD' ||
    raw === 'DD.MM.YYYY' ||
    raw === 'MMM D, YYYY' ||
    raw === 'MMMM D, YYYY' ||
    raw === 'custom'
  ) {
    return raw
  }
  if (settings?.dateFormatCustom === true) return 'custom'
  return 'MM/DD/YYYY'
}

export function isCustomDateFormat(settings: FieldSettings | null | undefined): boolean {
  return resolveDateFormat(settings) === 'custom'
}

export function resolveDateFormatPlaceholder(
  settings: FieldSettings | null | undefined,
  fallbackPlaceholder?: string | null,
): string {
  const custom = fallbackPlaceholder?.trim()
  if (custom) return custom
  const format = resolveDateFormat(settings)
  if (format === 'custom') {
    return settings?.customDateFormat?.trim() || 'AAAA-MM-JJ'
  }
  const match = DATE_FORMAT_OPTIONS.find((item) => item.value === format)
  return match?.label ?? 'MM/JJ/AAAA'
}

export function resolveFirstDayOfWeek(
  settings: FieldSettings | null | undefined,
): WeekStartDay {
  const raw = settings?.firstDayOfWeek
  if (
    raw === 'monday' ||
    raw === 'tuesday' ||
    raw === 'wednesday' ||
    raw === 'thursday' ||
    raw === 'friday' ||
    raw === 'saturday'
  ) {
    return raw
  }
  return 'sunday'
}

export function resolveMinDate(settings: FieldSettings | null | undefined): string | null {
  const raw = settings?.minDate?.trim()
  return raw || null
}

export function resolveMaxDate(settings: FieldSettings | null | undefined): string | null {
  const raw = settings?.maxDate?.trim()
  return raw || null
}

/** Accepte AAAA-MM-JJ ou JJ/MM/AAAA / MM/JJ/AAAA selon le format. */
export function normalizeDateInput(
  raw: string,
  settings: FieldSettings | null | undefined,
): string | null {
  const value = raw.trim()
  if (!value) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value

  const format = resolveDateFormat(settings)
  const parts = value.split(/[/.]/)
  if (parts.length !== 3) return null
  const [a, b, c] = parts
  if (!a || !b || !c) return null

  let year: string
  let month: string
  let day: string
  if (format === 'DD/MM/YYYY' || format === 'DD.MM.YYYY') {
    day = a.padStart(2, '0')
    month = b.padStart(2, '0')
    year = c
  } else if (format === 'YYYY-MM-DD' || format === 'YYYY/MM/DD') {
    year = a
    month = b.padStart(2, '0')
    day = c.padStart(2, '0')
  } else {
    // MM/DD/YYYY par défaut
    month = a.padStart(2, '0')
    day = b.padStart(2, '0')
    year = c
  }
  if (!/^\d{4}$/.test(year) || !/^\d{2}$/.test(month) || !/^\d{2}$/.test(day)) return null
  const iso = `${year}-${month}-${day}`
  const date = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(date.getTime())) return null
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() + 1 !== Number(month) ||
    date.getDate() !== Number(day)
  ) {
    return null
  }
  return iso
}

export function isDateInRange(
  iso: string,
  settings: FieldSettings | null | undefined,
): boolean {
  const min = resolveMinDate(settings)
  const max = resolveMaxDate(settings)
  if (min && iso < min) return false
  if (max && iso > max) return false
  return true
}

export function formatIsoForDisplay(
  iso: string | null | undefined,
  settings: FieldSettings | null | undefined,
): string {
  if (!iso?.trim()) return ''
  const [year, month, day] = iso.split('-')
  if (!year || !month || !day) return iso
  const format = resolveDateFormat(settings)
  const monthIndex = Number(month) - 1
  const shortMonths = [
    'janv.',
    'févr.',
    'mars',
    'avr.',
    'mai',
    'juin',
    'juil.',
    'août',
    'sept.',
    'oct.',
    'nov.',
    'déc.',
  ]
  const longMonths = [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre',
  ]
  if (format === 'DD/MM/YYYY') return `${day}/${month}/${year}`
  if (format === 'YYYY-MM-DD') return `${year}-${month}-${day}`
  if (format === 'YYYY/MM/DD') return `${year}/${month}/${day}`
  if (format === 'DD.MM.YYYY') return `${day}.${month}.${year}`
  if (format === 'MMM D, YYYY') {
    return `${shortMonths[monthIndex] ?? month} ${Number(day)}, ${year}`
  }
  if (format === 'MMMM D, YYYY') {
    return `${longMonths[monthIndex] ?? month} ${Number(day)}, ${year}`
  }
  if (format === 'custom') {
    const pattern = settings?.customDateFormat?.trim()
    if (!pattern) return `${year}-${month}-${day}`
    return pattern
      .replace(/AAAA|YYYY/gi, year)
      .replace(/MM/g, month)
      .replace(/JJ|DD/gi, day)
  }
  return `${month}/${day}/${year}`
}
