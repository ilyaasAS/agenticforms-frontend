import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_URL_LABEL = 'Site web'
export const DEFAULT_URL_ERROR = 'Veuillez saisir une URL valide.'

/** Vérifie une URL http(s) (ajoute https:// si schéma absent). */
export function isValidUrlValue(raw: string | null | undefined): boolean {
  const trimmed = raw?.trim() ?? ''
  if (!trimmed) return false
  try {
    const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
      ? trimmed
      : `https://${trimmed}`
    const parsed = new URL(withScheme)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function resolveUrlErrorMessage(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.errorMessage?.trim() || DEFAULT_URL_ERROR
}
