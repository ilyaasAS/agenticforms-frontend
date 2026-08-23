import { ELEMENT_CATALOG } from '../elements/elementCatalog'

const CATALOG_DEFAULT_LABELS = new Set(
  ELEMENT_CATALOG.map((item) => item.defaultLabel.trim()).filter(Boolean),
)

/**
 * Évite le double titre canvas : légende = libellé (ou libellé catalogue).
 */
export function sanitizeFieldCaption(
  label: string | null | undefined,
  caption: string | null | undefined,
): string | undefined {
  const trimmedCaption = caption?.trim() ?? ''
  if (!trimmedCaption) return undefined
  const trimmedLabel = label?.trim() ?? ''
  if (trimmedCaption === trimmedLabel) return undefined
  if (CATALOG_DEFAULT_LABELS.has(trimmedCaption)) return undefined
  return trimmedCaption
}
