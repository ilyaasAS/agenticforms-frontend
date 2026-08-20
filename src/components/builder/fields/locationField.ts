import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_LOCATION_LABEL = 'Coordonnées de localisation'
export const DEFAULT_LOCATION_BUTTON_LABEL = "Autoriser l'accès à la localisation"

export function resolveLocationButtonLabel(
  settings: FieldSettings | null | undefined,
): string {
  const custom = settings?.buttonLabel?.trim()
  return custom || DEFAULT_LOCATION_BUTTON_LABEL
}

export type LocationValue = {
  lat: number
  lng: number
  accuracy?: number
  label?: string
}

export function parseLocationValue(raw: string | null | undefined): LocationValue | null {
  if (!raw?.trim()) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      typeof (parsed as LocationValue).lat === 'number' &&
      typeof (parsed as LocationValue).lng === 'number'
    ) {
      return parsed as LocationValue
    }
  } catch {
    // legacy "lat,lng"
  }
  const parts = raw.split(',').map((part) => Number(part.trim()))
  if (parts.length >= 2 && parts.every((n) => Number.isFinite(n))) {
    return { lat: parts[0], lng: parts[1] }
  }
  return null
}

export function serializeLocationValue(value: LocationValue): string {
  return JSON.stringify(value)
}

export function formatLocationDisplay(value: LocationValue): string {
  if (value.label?.trim()) return value.label.trim()
  return `Latitude: ${value.lat}\nLongitude: ${value.lng}`
}
