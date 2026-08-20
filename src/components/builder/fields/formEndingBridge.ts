import type { EndingBlock, EndingElementId } from '../ending/endingTypes'
import { createEndingBlock, normalizeEndingConfig } from '../ending/endingTypes'
import type { CatalogElement } from '../elements/elementCatalog'

/** Catalogue formulaire → type de bloc page de fin (réutilisation exacte). */
const CATALOG_TO_ENDING_TYPE: Record<string, EndingElementId> = {
  h1: 'heading',
  heading: 'heading',
  paragraph: 'paragraph',
  banner: 'banner',
  divider: 'divider',
  html: 'html',
  image: 'image',
  video: 'video',
  pdf: 'pdf_viewer',
  social: 'social',
}

export type FormCanvasItem =
  | { kind: 'block'; id: string }
  | { kind: 'field'; id: number }

export function endingTypeForCatalogId(catalogId: string): EndingElementId | null {
  return CATALOG_TO_ENDING_TYPE[catalogId] ?? null
}

export function isEndingSharedCatalogElement(element: CatalogElement): boolean {
  return endingTypeForCatalogId(element.id) != null
}

export function createSharedEndingBlock(element: CatalogElement): EndingBlock {
  const type = endingTypeForCatalogId(element.id) ?? 'paragraph'
  return createEndingBlock(type, { label: element.label })
}

export function normalizeContentBlocks(raw: unknown): EndingBlock[] {
  if (!Array.isArray(raw)) return []
  // Réutilise le parseur de blocs de la page de fin.
  const fake = normalizeEndingConfig({
    type: 'page',
    confetti: false,
    hideMainBlock: true,
    blocks: raw as EndingBlock[],
  })
  return (fake.blocks ?? []).filter((block) => block.type !== 'thanks')
}

export function normalizeCanvasOrder(
  raw: unknown,
  blocks: EndingBlock[],
  fieldIds: number[],
): FormCanvasItem[] {
  const blockIds = new Set(blocks.map((block) => block.id))
  const fields = new Set(fieldIds)

  if (Array.isArray(raw) && raw.length > 0) {
    const parsed: FormCanvasItem[] = []
    for (const item of raw) {
      if (typeof item === 'string') {
        if (item.startsWith('block:')) {
          const id = item.slice('block:'.length)
          if (blockIds.has(id)) parsed.push({ kind: 'block', id })
        } else if (item.startsWith('field:')) {
          const id = Number(item.slice('field:'.length))
          if (fields.has(id)) parsed.push({ kind: 'field', id })
        }
        continue
      }
      if (!item || typeof item !== 'object') continue
      const kind = (item as { kind?: string }).kind
      if (kind === 'block') {
        const id = String((item as { id?: string }).id ?? '')
        if (blockIds.has(id)) parsed.push({ kind: 'block', id })
      } else if (kind === 'field') {
        const id = Number((item as { id?: number }).id)
        if (fields.has(id)) parsed.push({ kind: 'field', id })
      }
    }
    // Ajoute les éléments manquants en fin de liste.
    for (const block of blocks) {
      if (!parsed.some((item) => item.kind === 'block' && item.id === block.id)) {
        parsed.push({ kind: 'block', id: block.id })
      }
    }
    for (const fieldId of fieldIds) {
      if (!parsed.some((item) => item.kind === 'field' && item.id === fieldId)) {
        parsed.push({ kind: 'field', id: fieldId })
      }
    }
    return parsed
  }

  return [
    ...blocks.map((block) => ({ kind: 'block' as const, id: block.id })),
    ...fieldIds.map((id) => ({ kind: 'field' as const, id })),
  ]
}

export function canvasOrderToApi(order: FormCanvasItem[]): string[] {
  return order.map((item) =>
    item.kind === 'block' ? `block:${item.id}` : `field:${item.id}`,
  )
}
