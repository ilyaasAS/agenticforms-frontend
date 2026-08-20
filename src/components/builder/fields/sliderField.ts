import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_SLIDER_LABEL = 'Saisissez votre question ici'
export const DEFAULT_SLIDER_MIN = 0
export const DEFAULT_SLIDER_MAX = 100
export const DEFAULT_SLIDER_STEP = 1
export const DEFAULT_SLIDER_ERROR = 'Veuillez choisir une valeur.'

export function resolveSliderMin(
  settings: FieldSettings | null | undefined,
): number {
  const raw = settings?.sliderMin
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw
  return DEFAULT_SLIDER_MIN
}

export function resolveSliderMax(
  settings: FieldSettings | null | undefined,
): number {
  const min = resolveSliderMin(settings)
  const raw = settings?.sliderMax
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw > min ? raw : min + 1
  }
  return Math.max(DEFAULT_SLIDER_MAX, min + 1)
}

export function resolveSliderStep(
  settings: FieldSettings | null | undefined,
): number {
  const raw = settings?.sliderStep
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw
  return DEFAULT_SLIDER_STEP
}

export function showSliderCurrentValue(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.showCurrentValue !== false
}

export function showSliderAsPercentage(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.showAsPercentage === true
}

export function resolveSliderLeftLabel(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.sliderLeftLabel?.trim() ?? ''
}

export function resolveSliderRightLabel(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.sliderRightLabel?.trim() ?? ''
}

export function parseSliderValue(raw: string | null | undefined): number | null {
  if (!raw?.trim()) return null
  const n = Number(String(raw).trim().replace(',', '.'))
  if (!Number.isFinite(n)) return null
  return n
}

export function serializeSliderValue(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value)
}

export function snapSliderValue(
  value: number,
  settings: FieldSettings | null | undefined,
): number {
  const min = resolveSliderMin(settings)
  const max = resolveSliderMax(settings)
  const step = resolveSliderStep(settings)
  const clamped = Math.min(max, Math.max(min, value))
  const steps = Math.round((clamped - min) / step)
  const snapped = min + steps * step
  const rounded = Math.round(snapped * 1e6) / 1e6
  return Math.min(max, Math.max(min, rounded))
}

export function resolveSliderDefault(
  settings: FieldSettings | null | undefined,
): number | null {
  const parsed = parseSliderValue(settings?.defaultValue)
  if (parsed == null) return null
  return snapSliderValue(parsed, settings)
}

export function sliderPercent(
  value: number,
  settings: FieldSettings | null | undefined,
): number {
  const min = resolveSliderMin(settings)
  const max = resolveSliderMax(settings)
  if (max <= min) return 0
  return Math.round(((value - min) / (max - min)) * 100)
}

export function formatSliderDisplay(
  value: number | null,
  settings: FieldSettings | null | undefined,
): string {
  if (value == null) return ''
  if (showSliderAsPercentage(settings)) {
    return `${sliderPercent(value, settings)} %`
  }
  if (showSliderCurrentValue(settings)) {
    return `${serializeSliderValue(value)} / ${serializeSliderValue(resolveSliderMax(settings))}`
  }
  return ''
}

export function isValidSliderValue(
  raw: string | null | undefined,
  settings: FieldSettings | null | undefined,
): boolean {
  const n = parseSliderValue(raw)
  if (n == null) return false
  const min = resolveSliderMin(settings)
  const max = resolveSliderMax(settings)
  if (n < min || n > max) return false
  const snapped = snapSliderValue(n, settings)
  return Math.abs(snapped - n) < 1e-6
}

export function resolveSliderErrorMessage(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.errorMessage?.trim() || DEFAULT_SLIDER_ERROR
}
