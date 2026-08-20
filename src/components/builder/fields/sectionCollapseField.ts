import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_SECTION_LABEL = 'Titre de la section'
export const DEFAULT_SECTION_COLOR = '#f3efe6'

export function resolveSectionColor(
  settings: FieldSettings | null | undefined,
): string {
  const raw = settings?.sectionColor?.trim()
  if (raw && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(raw)) return raw
  return DEFAULT_SECTION_COLOR
}

export function resolveSectionCollapsible(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.isCollapsible === true
}
