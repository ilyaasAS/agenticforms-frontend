import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_SWITCH_OPTIONS = ['Oui', 'Non']
export const DEFAULT_SWITCH_LABEL = 'Tapez votre question ici'

export function resolveSwitchOnValue(
  options: string[] | null | undefined,
  settings: FieldSettings | null | undefined,
): string {
  const list = options?.length ? options : DEFAULT_SWITCH_OPTIONS
  if (settings?.customValues === true && settings.optionValues?.[0]?.trim()) {
    return settings.optionValues[0]!.trim()
  }
  return list[0]!.trim() || 'Oui'
}

export function resolveSwitchOffValue(
  options: string[] | null | undefined,
  settings: FieldSettings | null | undefined,
): string {
  const list = options?.length ? options : DEFAULT_SWITCH_OPTIONS
  if (settings?.customValues === true && settings.optionValues?.[1]?.trim()) {
    return settings.optionValues[1]!.trim()
  }
  return (list[1] ?? 'Non').trim() || 'Non'
}

export function isSwitchOn(
  value: string | null | undefined,
  options: string[] | null | undefined,
  settings: FieldSettings | null | undefined,
): boolean {
  const raw = value?.trim() ?? ''
  if (!raw) return false
  const onValue = resolveSwitchOnValue(options, settings)
  const list = options?.length ? options : DEFAULT_SWITCH_OPTIONS
  return raw === onValue || raw === list[0] || raw === 'true' || raw === 'Oui' || raw === '1'
}

export function isSwitchDefaultOn(settings: FieldSettings | null | undefined): boolean {
  const raw = settings?.defaultValue?.trim() ?? ''
  return raw === 'true' || raw === '1' || raw === 'Oui' || raw === 'on'
}
