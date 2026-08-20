import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_PHONE_LABEL = 'Numéro de téléphone'
export const DEFAULT_PHONE_COUNTRY = 'US'

export type PhoneCountry = {
  code: string
  dial: string
  flag: string
  label: string
}

/** Pays courants pour le sélecteur drapeau (Fillout-like). */
export const PHONE_COUNTRIES: PhoneCountry[] = [
  { code: 'US', dial: '+1', flag: '🇺🇸', label: 'États-Unis' },
  { code: 'CA', dial: '+1', flag: '🇨🇦', label: 'Canada' },
  { code: 'FR', dial: '+33', flag: '🇫🇷', label: 'France' },
  { code: 'BE', dial: '+32', flag: '🇧🇪', label: 'Belgique' },
  { code: 'CH', dial: '+41', flag: '🇨🇭', label: 'Suisse' },
  { code: 'LU', dial: '+352', flag: '🇱🇺', label: 'Luxembourg' },
  { code: 'GB', dial: '+44', flag: '🇬🇧', label: 'Royaume-Uni' },
  { code: 'DE', dial: '+49', flag: '🇩🇪', label: 'Allemagne' },
  { code: 'ES', dial: '+34', flag: '🇪🇸', label: 'Espagne' },
  { code: 'IT', dial: '+39', flag: '🇮🇹', label: 'Italie' },
  { code: 'PT', dial: '+351', flag: '🇵🇹', label: 'Portugal' },
  { code: 'NL', dial: '+31', flag: '🇳🇱', label: 'Pays-Bas' },
  { code: 'MA', dial: '+212', flag: '🇲🇦', label: 'Maroc' },
  { code: 'DZ', dial: '+213', flag: '🇩🇿', label: 'Algérie' },
  { code: 'TN', dial: '+216', flag: '🇹🇳', label: 'Tunisie' },
  { code: 'SN', dial: '+221', flag: '🇸🇳', label: 'Sénégal' },
  { code: 'CI', dial: '+225', flag: '🇨🇮', label: "Côte d'Ivoire" },
  { code: 'AU', dial: '+61', flag: '🇦🇺', label: 'Australie' },
  { code: 'BR', dial: '+55', flag: '🇧🇷', label: 'Brésil' },
  { code: 'IN', dial: '+91', flag: '🇮🇳', label: 'Inde' },
]

export type PhoneValue = {
  country: string
  number: string
}

export function resolvePhoneCountry(
  settings: FieldSettings | null | undefined,
): string {
  const raw = settings?.phoneCountry?.trim().toUpperCase()
  if (raw && PHONE_COUNTRIES.some((item) => item.code === raw)) return raw
  return DEFAULT_PHONE_COUNTRY
}

export function resolvePhoneDefaultCountryEnabled(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.phoneDefaultCountryEnabled === true
}

export function resolveHideCountrySelection(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.hideCountrySelection === true
}

export function phoneCountryMeta(code: string): PhoneCountry {
  const upper = code.trim().toUpperCase()
  return (
    PHONE_COUNTRIES.find((item) => item.code === upper) ??
    PHONE_COUNTRIES.find((item) => item.code === DEFAULT_PHONE_COUNTRY)!
  )
}

export function parsePhoneValue(
  raw: string | null | undefined,
  fallbackCountry = DEFAULT_PHONE_COUNTRY,
): PhoneValue {
  if (!raw?.trim()) {
    return { country: fallbackCountry, number: '' }
  }
  try {
    const parsed = JSON.parse(raw) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>
      const country =
        typeof obj.country === 'string' && obj.country.trim()
          ? obj.country.trim().toUpperCase()
          : fallbackCountry
      const number = typeof obj.number === 'string' ? obj.number : ''
      return { country: resolvePhoneCountry({ phoneCountry: country }), number }
    }
  } catch {
    // Valeur texte simple → numéro national.
  }
  return { country: fallbackCountry, number: raw.trim() }
}

export function serializePhoneValue(value: PhoneValue): string {
  return JSON.stringify({
    country: value.country || DEFAULT_PHONE_COUNTRY,
    number: value.number ?? '',
  })
}

/** Affiche le numéro (ou placeholder) sans JSON. */
export function phoneDisplayNumber(
  raw: string | null | undefined,
  settings: FieldSettings | null | undefined,
): string {
  const fallback = resolvePhoneCountry(settings)
  const parsed = parsePhoneValue(raw, fallback)
  return parsed.number
}

export function buildPhoneDefaultAnswer(
  settings: FieldSettings | null | undefined,
): string | null {
  const number = settings?.defaultValue?.trim() ?? ''
  if (!number) return null
  return serializePhoneValue({
    country: resolvePhoneCountry(settings),
    number,
  })
}
