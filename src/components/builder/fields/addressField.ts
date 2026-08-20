import type { AddressSubfield, FieldSettings } from '../../../forms/types'

export const ADDRESS_SUBFIELD_OPTIONS: Array<{ id: AddressSubfield; label: string }> = [
  { id: 'address', label: 'Adresse' },
  { id: 'address2', label: 'Adresse ligne 2' },
  { id: 'city', label: 'Ville' },
  { id: 'state', label: 'État' },
  { id: 'zip', label: 'Code postal' },
  { id: 'country', label: 'Pays' },
]

export const DEFAULT_ADDRESS_REQUIRED_SUBFIELDS: AddressSubfield[] = [
  'address',
  'city',
  'state',
  'zip',
  'country',
]

/** Liste courte de pays (libellés FR) pour le sélecteur Adresse. */
export const ADDRESS_COUNTRIES: string[] = [
  'France',
  'Belgique',
  'Suisse',
  'Luxembourg',
  'Canada',
  'États-Unis',
  'Royaume-Uni',
  'Allemagne',
  'Espagne',
  'Italie',
  'Portugal',
  'Pays-Bas',
  'Maroc',
  'Algérie',
  'Tunisie',
  'Sénégal',
  "Côte d'Ivoire",
  'Autre',
]

export type AddressValue = {
  address?: string
  address2?: string
  city?: string
  state?: string
  zip?: string
  country?: string
}

export function parseAddressValue(raw: string | null | undefined): AddressValue {
  if (!raw?.trim()) return {}
  try {
    const parsed = JSON.parse(raw) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>
      return {
        address: typeof obj.address === 'string' ? obj.address : '',
        address2: typeof obj.address2 === 'string' ? obj.address2 : '',
        city: typeof obj.city === 'string' ? obj.city : '',
        state: typeof obj.state === 'string' ? obj.state : '',
        zip: typeof obj.zip === 'string' ? obj.zip : '',
        country: typeof obj.country === 'string' ? obj.country : '',
      }
    }
  } catch {
    // Ancienne valeur texte unique → ligne d'adresse.
  }
  return { address: raw }
}

export function serializeAddressValue(value: AddressValue): string {
  return JSON.stringify({
    address: value.address ?? '',
    address2: value.address2 ?? '',
    city: value.city ?? '',
    state: value.state ?? '',
    zip: value.zip ?? '',
    country: value.country ?? '',
  })
}

export function resolveAddressRequiredSubfields(
  settings: FieldSettings | null | undefined,
  required: boolean,
): AddressSubfield[] {
  if (!required) return []
  if (settings?.requiredSubfields?.length) return settings.requiredSubfields
  return DEFAULT_ADDRESS_REQUIRED_SUBFIELDS
}

/** Sous-champs requis encore vides (ignore Pays si pays fixe / prérempli). */
export function missingRequiredAddressSubfields(
  value: AddressValue,
  requiredKeys: AddressSubfield[],
  settings?: FieldSettings | null,
): AddressSubfield[] {
  return requiredKeys.filter((key) => {
    // Le sélecteur Pays a toujours une valeur (défaut ou pays fixe).
    if (key === 'country') return false
    if (key === 'address2' && settings?.showAddressLine2 !== true) return false
    return !(value[key] ?? '').trim()
  })
}
