import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_MULTIPLE_CHOICE_LABEL = 'Tapez votre question ici'
export const DEFAULT_MULTIPLE_CHOICE_OPTIONS = ['Option 1', 'Option 2']
export const DEFAULT_DROPDOWN_LABEL = 'Tapez votre question ici'
export const DEFAULT_DROPDOWN_OPTIONS = ['Option 1', 'Option 2']
export const OTHER_OPTION_LABEL = 'Autre'

export type ChoiceStyle = 'bubble' | 'standard'
export type ChoiceOptionsLayout = 'wrap' | 'single' | 'two'

export function resolveChoiceStyle(
  settings: FieldSettings | null | undefined,
): ChoiceStyle {
  return settings?.choiceStyle === 'bubble' ? 'bubble' : 'standard'
}

export function resolveChoiceOptionsLayout(
  settings: FieldSettings | null | undefined,
): ChoiceOptionsLayout {
  const layout = settings?.optionsLayout
  if (layout === 'wrap' || layout === 'two') return layout
  return 'single'
}

export function allowOtherOption(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.allowOther === true
}

export function hasCustomOptionValues(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.customValues === true
}

export function shouldRandomizeOptions(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.randomizeOrder === true
}

/** Valeur stockée / soumise pour une option (valeurs perso. si activées). */
export function resolveOptionSubmitValue(
  optionLabel: string,
  options: string[],
  settings: FieldSettings | null | undefined,
): string {
  if (!hasCustomOptionValues(settings)) return optionLabel
  const values = settings?.optionValues ?? []
  const index = options.indexOf(optionLabel)
  if (index >= 0 && values[index]?.trim()) return values[index]!.trim()
  return optionLabel
}

export function syncOptionValues(
  options: string[],
  previousOptions: string[],
  previousValues: string[] | null | undefined,
): string[] {
  const prev = previousValues ?? []
  return options.map((option, index) => {
    const oldIndex = previousOptions.indexOf(option)
    if (oldIndex >= 0 && prev[oldIndex]?.trim()) return prev[oldIndex]!
    if (prev[index]?.trim() && previousOptions[index] === option) return prev[index]!
    return option
  })
}

export function parseBulkOptions(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

/** Mélange stable pour une session (évite de réordonner à chaque render). */
export function shuffleOptions<T>(items: T[], seed: string): T[] {
  const result = [...items]
  let h = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  for (let i = result.length - 1; i > 0; i -= 1) {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    const j = Math.abs(h) % (i + 1)
    const tmp = result[i]!
    result[i] = result[j]!
    result[j] = tmp
  }
  return result
}

export function isOtherSelectedValue(value: string | null | undefined): boolean {
  if (!value?.trim()) return false
  return (
    value === OTHER_OPTION_LABEL ||
    value.startsWith(`${OTHER_OPTION_LABEL}:`) ||
    value.startsWith('__other__:')
  )
}

export function otherFreeText(value: string | null | undefined): string {
  if (!value) return ''
  if (value.startsWith(`${OTHER_OPTION_LABEL}:`)) {
    return value.slice(OTHER_OPTION_LABEL.length + 1).trim()
  }
  if (value.startsWith('__other__:')) {
    return value.slice('__other__:'.length).trim()
  }
  if (value === OTHER_OPTION_LABEL) return ''
  return ''
}

export function serializeOtherValue(text: string): string {
  const trimmed = text.trim()
  return trimmed ? `${OTHER_OPTION_LABEL}: ${trimmed}` : OTHER_OPTION_LABEL
}
