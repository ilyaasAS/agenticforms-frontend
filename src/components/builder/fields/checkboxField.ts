import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_CHECKBOX_LABEL = 'Tapez votre question ici'
export const DEFAULT_CHECKBOX_OPTIONS = ['Oui']

export function resolveCheckboxOnValue(
  options: string[] | null | undefined,
  settings: FieldSettings | null | undefined,
): string {
  const list = options?.length ? options : DEFAULT_CHECKBOX_OPTIONS
  if (settings?.customValues === true && settings.optionValues?.[0]?.trim()) {
    return settings.optionValues[0]!.trim()
  }
  return list[0]!.trim() || 'Oui'
}

export function isCheckboxOn(
  value: string | null | undefined,
  options: string[] | null | undefined,
  settings: FieldSettings | null | undefined,
): boolean {
  const raw = value?.trim() ?? ''
  if (!raw) return false
  const onValue = resolveCheckboxOnValue(options, settings)
  const list = options?.length ? options : DEFAULT_CHECKBOX_OPTIONS
  return (
    raw === onValue ||
    raw === list[0] ||
    raw === 'true' ||
    raw === 'Oui' ||
    raw === '1' ||
    raw === 'on'
  )
}

export function isCheckboxDefaultOn(settings: FieldSettings | null | undefined): boolean {
  const raw = settings?.defaultValue?.trim() ?? ''
  return raw === 'true' || raw === '1' || raw === 'Oui' || raw === 'on'
}
