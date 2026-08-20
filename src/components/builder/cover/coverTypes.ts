import type { CoverLayoutId, FormPage } from '../../dashboard/forms/formData'

export type { CoverLayoutId }

export const DEFAULT_COVER_BUTTON_TEXT = 'Commencer'
export const DEFAULT_COVER_LAYOUT: CoverLayoutId = 'centered'
export const DEFAULT_COVER_PAGE_TITLE = 'page de couverture'

export const COVER_LAYOUTS: Array<{
  id: CoverLayoutId
  label: string
  description: string
}> = [
  { id: 'centered', label: 'Centré', description: 'Aucun média' },
  { id: 'split-left', label: 'Split gauche', description: 'Média à gauche' },
  { id: 'split-right', label: 'Split droite', description: 'Média à droite' },
  { id: 'card', label: 'Plein écran', description: 'Image de fond' },
]

export function getCoverButtonText(page: Pick<FormPage, 'buttonText'>): string {
  const value = page.buttonText?.trim()
  if (!value || value === 'Start') return DEFAULT_COVER_BUTTON_TEXT
  return value
}

export function getCoverLayout(page: Pick<FormPage, 'customCoverLayout'>): CoverLayoutId {
  const layout = page.customCoverLayout
  if (
    layout === 'centered' ||
    layout === 'split-left' ||
    layout === 'split-right' ||
    layout === 'card'
  ) {
    return layout
  }
  return DEFAULT_COVER_LAYOUT
}

export function isCustomCoverLayout(layout: CoverLayoutId): boolean {
  return layout !== DEFAULT_COVER_LAYOUT
}

export type CoverReferenceTabId =
  | 'fields'
  | 'url'
  | 'calculations'
  | 'datetime'
  | 'contact'

export type CoverReferenceItem = {
  id: string
  label: string
  insertText: string
  hint?: string
}
