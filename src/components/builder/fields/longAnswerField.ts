import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_TEXTAREA_ROWS = 4
export const DEFAULT_LONG_ANSWER_LABEL = 'Tapez votre question ici'

export function resolveTextareaRows(
  settings: FieldSettings | null | undefined,
): number {
  const raw = settings?.rows
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.min(30, Math.max(1, Math.round(raw)))
  }
  return DEFAULT_TEXTAREA_ROWS
}
