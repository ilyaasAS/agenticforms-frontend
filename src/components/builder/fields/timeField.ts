import type { FieldSettings } from '../../../forms/types'
import { formatTimeForDisplay, normalizeTimeToHHMM } from './dateTimeField'

export {
  DEFAULT_TIME_STEP_MINUTES,
  TIME_FORMAT_OPTIONS,
  buildTimeOptions,
  formatTimeForDisplay,
  isCustomTimeFormat,
  isTimeInRange,
  normalizeTimeToHHMM,
  resolveMaxTime,
  resolveMinTime,
  resolveTimeFormat,
  resolveTimeStepMinutes,
  type TimeFormatPreset,
} from './dateTimeField'

export const DEFAULT_TIME_LABEL = 'Heure'

/** Affiche la valeur par défaut / réponse selon le format choisi. */
export function resolveTimeDisplayValue(
  raw: string | null | undefined,
  settings: FieldSettings | null | undefined,
): string {
  const normalized = normalizeTimeToHHMM(raw?.trim() || '')
  if (!normalized) return raw?.trim() || ''
  return formatTimeForDisplay(normalized, settings)
}

/** Espace réservé du champ (vide si non défini). */
export function resolveTimePlaceholder(
  _settings: FieldSettings | null | undefined,
  placeholder: string | null | undefined,
): string {
  return placeholder?.trim() || ''
}
