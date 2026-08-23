import type { FormStatus, FormSummary } from '../../forms/types'
import { formatModifiedAgo, formStatusLabel } from '../../forms/types'

export type DashboardForm = {
  id: number
  title: string
  status: 'Actif' | 'Brouillon' | 'Archivé'
  statusCode: FormStatus
  fieldCount: number
  modifiedAgo: string
  updatedAt: string
  scheduling: boolean
  /** Lien public copiable uniquement si le formulaire a déjà été publié. */
  published: boolean
}

export function toDashboardForm(summary: FormSummary): DashboardForm {
  return {
    id: summary.id,
    title: summary.title,
    status: formStatusLabel(summary.status),
    statusCode: summary.status,
    fieldCount: summary.fieldCount,
    modifiedAgo: formatModifiedAgo(summary.updatedAt),
    updatedAt: summary.updatedAt,
    scheduling: Boolean(summary.scheduling),
    published: summary.status === 'PUBLISHED',
  }
}

export const creationTypes = ['Application', 'Base de donnée', 'Formulaire'] as const

export type CreationType = (typeof creationTypes)[number]

export const defaultPrompts: Record<CreationType, string> = {
  Formulaire:
    'Créer un formulaire de satisfaction pour mon restaurant avec nom, email et note de 1 à 5.',
  'Base de donnée': '',
  Application:
    'Créer un site web et collecter les réservations et les coordonnées clients dans une base de données...',
}

export const promptPlaceholders: Record<CreationType, string> = {
  Formulaire: 'Décrivez le formulaire que vous souhaitez créer...',
  'Base de donnée': 'Construire une base de données qui...',
  Application:
    'Créer un site web et collecter les réservations et les coordonnées clients dans une base de données...',
}
