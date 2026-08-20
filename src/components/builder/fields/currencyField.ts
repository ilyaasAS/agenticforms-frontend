import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_CURRENCY_LABEL = 'Choisissez un montant'
export const DEFAULT_CURRENCY_CODE = 'USD'

export type CurrencyFormatPreset = 'us' | 'europe' | 'canada'

export const CURRENCY_FORMAT_OPTIONS: Array<{
  value: CurrencyFormatPreset
  label: string
}> = [
  { value: 'us', label: 'États-Unis (ex. 12 100,50)' },
  { value: 'europe', label: 'Europe (ex. 12.100,50)' },
  { value: 'canada', label: 'Canada (ex. 12 100,50)' },
]

/** Symboles courants (affichage UI). */
export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  JPY: '¥',
  CAD: 'C$',
  AUD: 'A$',
  CHF: 'CHF',
  CNY: '¥',
  MAD: 'MAD',
}

/** Taux approximatifs vers USD (aperçu éditeur / public — pas un FX live). */
const APPROX_RATE_TO_USD: Record<string, number> = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  INR: 0.012,
  JPY: 0.0067,
  CAD: 0.74,
  AUD: 0.66,
  CHF: 1.12,
  CNY: 0.14,
  MAD: 0.1,
}

export function resolveCurrencyCode(
  settings: FieldSettings | null | undefined,
): string {
  const raw = settings?.currencyCode?.trim().toUpperCase()
  return raw || DEFAULT_CURRENCY_CODE
}

export function resolveConvertCurrency(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.convertCurrency === true
}

export function resolveConvertToCurrency(
  settings: FieldSettings | null | undefined,
): string {
  const raw = settings?.convertToCurrency?.trim().toUpperCase()
  return raw || 'EUR'
}

export function resolveCurrencyFormatEnabled(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.currencyFormatEnabled !== false
}

export function resolveCurrencyFormat(
  settings: FieldSettings | null | undefined,
): CurrencyFormatPreset {
  const raw = settings?.currencyFormat
  if (raw === 'europe' || raw === 'canada' || raw === 'us') return raw
  return 'us'
}

export function currencySymbolFor(code: string): string {
  const upper = code.trim().toUpperCase()
  return CURRENCY_SYMBOLS[upper] || upper
}

export function parseCurrencyAmount(raw: string | null | undefined): number | null {
  if (!raw?.trim()) return null
  const cleaned = raw
    .trim()
    .replace(/[^\d,.\-]/g, '')
    .replace(/\s/g, '')
  if (!cleaned || cleaned === '-' || cleaned === '.' || cleaned === ',') return null
  // Si virgule et point : dernier séparateur = décimal
  let normalized = cleaned
  const lastComma = normalized.lastIndexOf(',')
  const lastDot = normalized.lastIndexOf('.')
  if (lastComma >= 0 && lastDot >= 0) {
    if (lastComma > lastDot) {
      normalized = normalized.replace(/\./g, '').replace(',', '.')
    } else {
      normalized = normalized.replace(/,/g, '')
    }
  } else if (lastComma >= 0) {
    normalized = normalized.replace(',', '.')
  }
  const n = Number(normalized)
  return Number.isFinite(n) ? n : null
}

export function formatCurrencyNumber(
  amount: number,
  format: CurrencyFormatPreset,
): string {
  const abs = Math.abs(amount)
  const sign = amount < 0 ? '-' : ''
  const fixed = abs.toFixed(2)
  const [intPart, decPart = '00'] = fixed.split('.')
  const digits = intPart ?? '0'

  if (format === 'europe') {
    const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    return `${sign}${grouped},${decPart}`
  }
  // us & canada (Fillout FR) : espace milliers, virgule décimale
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return `${sign}${grouped},${decPart}`
}

export function formatCurrencyDisplay(
  amount: number | null,
  settings: FieldSettings | null | undefined,
  options?: { showSymbol?: boolean; fallback?: string },
): string {
  const showSymbol = options?.showSymbol !== false
  const code = resolveCurrencyCode(settings)
  const symbol = currencySymbolFor(code)
  if (amount == null || !Number.isFinite(amount)) {
    return options?.fallback ?? (showSymbol ? `${symbol} ` : '')
  }
  const format = resolveCurrencyFormatEnabled(settings)
    ? resolveCurrencyFormat(settings)
    : 'us'
  const numberPart = formatCurrencyNumber(amount, format)
  return showSymbol ? `${symbol} ${numberPart}` : numberPart
}

export function convertCurrencyAmount(
  amount: number,
  fromCode: string,
  toCode: string,
): number | null {
  const from = fromCode.trim().toUpperCase()
  const to = toCode.trim().toUpperCase()
  if (from === to) return amount
  const fromRate = APPROX_RATE_TO_USD[from]
  const toRate = APPROX_RATE_TO_USD[to]
  if (!fromRate || !toRate) return null
  const inUsd = amount * fromRate
  return inUsd / toRate
}

export function formatConvertedCurrencyLine(
  amount: number | null,
  settings: FieldSettings | null | undefined,
): string | null {
  if (!resolveConvertCurrency(settings) || amount == null) return null
  const from = resolveCurrencyCode(settings)
  const to = resolveConvertToCurrency(settings)
  const converted = convertCurrencyAmount(amount, from, to)
  if (converted == null) return null
  const format = resolveCurrencyFormatEnabled(settings)
    ? resolveCurrencyFormat(settings)
    : 'us'
  const symbol = currencySymbolFor(to)
  return `Convertit en ${symbol} ${formatCurrencyNumber(converted, format)}`
}
