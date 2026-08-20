import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_OPINION_LABEL = 'Noter'
export const DEFAULT_SCALE_START = 1
export const DEFAULT_SCALE_END = 10
export const DEFAULT_OPINION_ERROR = 'Veuillez choisir une note.'
/** Aligné Fillout : ex. 0→100 (101 cases). */
export const MAX_SCALE_SPAN = 100

export function resolveScaleStart(
  settings: FieldSettings | null | undefined,
): number {
  const raw = settings?.scaleStart
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.round(raw)
  return DEFAULT_SCALE_START
}

export function resolveScaleEnd(
  settings: FieldSettings | null | undefined,
): number {
  const raw = settings?.scaleEnd
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.round(raw)
  return DEFAULT_SCALE_END
}

export function resolveOpinionScaleValues(
  settings: FieldSettings | null | undefined,
): number[] {
  let start = resolveScaleStart(settings)
  let end = resolveScaleEnd(settings)
  if (end < start) {
    const tmp = start
    start = end
    end = tmp
  }
  if (end - start > MAX_SCALE_SPAN) {
    end = start + MAX_SCALE_SPAN
  }
  const values: number[] = []
  for (let i = start; i <= end; i += 1) values.push(i)
  return values.length > 0 ? values : [DEFAULT_SCALE_START]
}

export function resolveScaleLeftLabel(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.scaleLeftLabel?.trim() || settings?.sliderLeftLabel?.trim() || ''
}

export function resolveScaleRightLabel(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.scaleRightLabel?.trim() || settings?.sliderRightLabel?.trim() || ''
}

export function parseOpinionValue(raw: string | null | undefined): number | null {
  if (!raw?.trim()) return null
  const n = Number(String(raw).trim().replace(',', '.'))
  if (!Number.isFinite(n) || !Number.isInteger(n)) return null
  return n
}

export function serializeOpinionValue(value: number): string {
  return String(value)
}

export function resolveOpinionDefault(
  settings: FieldSettings | null | undefined,
): number | null {
  const parsed = parseOpinionValue(settings?.defaultValue)
  if (parsed == null) return null
  const values = resolveOpinionScaleValues(settings)
  return values.includes(parsed) ? parsed : null
}

export function isValidOpinionValue(
  raw: string | null | undefined,
  settings: FieldSettings | null | undefined,
): boolean {
  const n = parseOpinionValue(raw)
  if (n == null) return false
  return resolveOpinionScaleValues(settings).includes(n)
}

export function resolveOpinionErrorMessage(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.errorMessage?.trim() || DEFAULT_OPINION_ERROR
}
