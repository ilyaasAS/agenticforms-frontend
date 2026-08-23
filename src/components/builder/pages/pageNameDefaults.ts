import type { FormPage, FormPageType } from '../../dashboard/forms/formData'
import { DEFAULT_COVER_PAGE_TITLE } from '../cover/coverTypes'

/** Types de page qui ouvrent la popup « Nommez votre page… » à la création. */
export type PageNameModalType = Extract<
  FormPageType,
  'form' | 'cover' | 'ending' | 'review' | 'login' | 'scheduling'
>

export const PAGE_NAME_MODAL_TITLES: Record<PageNameModalType, string> = {
  form: 'Nommez votre page de formulaire',
  cover: 'Nommez votre page de couverture',
  ending: 'Nommez votre page de fin',
  review: 'Nommez votre page review',
  login: 'Nommez votre page de connexion',
  scheduling: 'Nommez votre page de planification',
}

export const PAGE_NAME_FALLBACKS: Record<PageNameModalType, string> = {
  form: 'Page',
  cover: DEFAULT_COVER_PAGE_TITLE,
  ending: 'Fin',
  review: 'Revoir',
  login: 'Login',
  scheduling: 'Planification',
}

export function countPagesOfType(pages: FormPage[], type: FormPageType): number {
  return pages.filter((page) => page.type === type).length
}

export function defaultPageNavLabel(type: PageNameModalType, pages: FormPage[]): string {
  const count = countPagesOfType(pages, type)

  if (type === 'cover') {
    if (count === 0) return DEFAULT_COVER_PAGE_TITLE
    return count === 1 ? 'Couverture 2' : `Couverture ${count + 1}`
  }

  const base = PAGE_NAME_FALLBACKS[type]
  if (count === 0) return base
  return `${base} ${count + 1}`
}
