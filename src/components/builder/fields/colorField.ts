import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_COLOR_LABEL = 'Choisissez une couleur'
export const DEFAULT_COLOR_BUTTON = 'Choisissez une couleur'
export const DEFAULT_COLOR_ERROR = 'Veuillez choisir une couleur valide.'

const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

export function normalizeHexColor(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim() ?? ''
  if (!trimmed) return null
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`
  if (!HEX_RE.test(withHash)) return null
  if (withHash.length === 4) {
    const r = withHash[1]
    const g = withHash[2]
    const b = withHash[3]
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
  }
  return withHash.toUpperCase()
}

export function isValidHexColor(raw: string | null | undefined): boolean {
  return normalizeHexColor(raw) != null
}

export function resolveColorErrorMessage(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.errorMessage?.trim() || DEFAULT_COLOR_ERROR
}

export function resolveColorButtonLabel(
  value: string | null | undefined,
): string {
  const hex = normalizeHexColor(value)
  return hex ?? DEFAULT_COLOR_BUTTON
}
