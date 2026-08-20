import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_RATING_LABEL = 'Noter'
export const DEFAULT_STAR_COUNT = 5
export const DEFAULT_STAR_COLOR = '#f5e6c8'
export const DEFAULT_RATING_ERROR = 'Veuillez choisir une note.'

export function resolveStarCount(
  settings: FieldSettings | null | undefined,
): number {
  const raw = settings?.starCount
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.min(10, Math.max(1, Math.round(raw)))
  }
  return DEFAULT_STAR_COUNT
}

export function resolveStarColor(
  settings: FieldSettings | null | undefined,
): string {
  const color = settings?.starColor?.trim()
  if (color && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color)) return color
  return DEFAULT_STAR_COLOR
}

export function allowHalfStars(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.allowHalfStars === true
}

/** Modifiable côté répondant (défaut : oui). */
export function isRatingEditable(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.ratingEditable !== false
}

export function parseRatingValue(raw: string | null | undefined): number | null {
  if (!raw?.trim()) return null
  const n = Number(String(raw).trim().replace(',', '.'))
  if (!Number.isFinite(n) || n <= 0) return null
  return n
}

export function serializeRatingValue(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value)
}

export function resolveRatingDefault(
  settings: FieldSettings | null | undefined,
): number | null {
  return parseRatingValue(settings?.defaultValue)
}

export function snapRatingValue(
  value: number,
  settings: FieldSettings | null | undefined,
): number {
  const max = resolveStarCount(settings)
  const clamped = Math.min(max, Math.max(allowHalfStars(settings) ? 0.5 : 1, value))
  if (allowHalfStars(settings)) {
    return Math.round(clamped * 2) / 2
  }
  return Math.round(clamped)
}

export function isValidRatingValue(
  raw: string | null | undefined,
  settings: FieldSettings | null | undefined,
): boolean {
  const n = parseRatingValue(raw)
  if (n == null) return false
  const max = resolveStarCount(settings)
  if (n < (allowHalfStars(settings) ? 0.5 : 1) || n > max) return false
  if (allowHalfStars(settings)) {
    return Math.abs(n * 2 - Math.round(n * 2)) < 1e-9
  }
  return Number.isInteger(n)
}

export function resolveRatingErrorMessage(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.errorMessage?.trim() || DEFAULT_RATING_ERROR
}

/** Remplissage 0–1 pour l’étoile d’index 0-based. */
export function starFillAmount(value: number | null, index: number): number {
  if (value == null || value <= 0) return 0
  return Math.min(1, Math.max(0, value - index))
}
