import type { FormPage, FormQuestion } from '../../dashboard/forms/formData'
import {
  isSchedulingSlotField,
  schedulingPageReviewLabel,
} from '../scheduling/schedulingMeta'
import {
  formatReviewValue,
  normalizeReviewConfig,
  type ReviewConfig,
  type ReviewRow,
} from './reviewTypes'

const DISPLAY_FIELD_TYPES = new Set([
  'HEADING',
  'PARAGRAPH',
  'BANNER',
  'DIVIDER',
  'IMAGE',
  'VIDEO',
  'HTML',
  'PDF',
])

function isDisplayLike(fieldType: string | undefined, uiComponent?: string | null): boolean {
  if (fieldType && DISPLAY_FIELD_TYPES.has(fieldType)) return true
  const ui = (uiComponent ?? '').toLowerCase()
  return ['heading', 'h1', 'h2', 'h3', 'paragraph', 'banner', 'divider'].includes(ui)
}

type ReviewSourcePage = {
  id: string
  type: string
  title?: string | null
  navLabel?: string | null
  description?: string | null
}

type ReviewFieldLike = {
  id?: number
  label?: string | null
  texte_question?: string | null
  fieldType?: string | null
  uiComponent?: string | null
  settings?: { schedulingSlot?: boolean | null } | null
}

const GENERIC_REVIEW_LABELS: Record<string, string> = {
  'Saisissez le mot de passe': 'Mot de passe',
  'Saisissez votre question ici': 'Question',
  'Tapez votre question ici': 'Question',
  'Votre réponse': 'Réponse',
}

/** Libellé lisible en page Revoir (évite placeholders catalogue / IA). */
export function reviewFieldDisplayLabel(
  field: ReviewFieldLike,
  sourcePage?: ReviewSourcePage | null,
): string {
  if (isSchedulingSlotField(field)) {
    const raw = field.label ?? field.texte_question
    return schedulingPageReviewLabel(sourcePage ?? null, raw)
  }
  const raw = (field.label ?? field.texte_question ?? '').trim()
  if (!raw) {
    return field.fieldType?.toUpperCase() === 'PASSWORD' ? 'Mot de passe' : 'Champ'
  }
  const mapped = GENERIC_REVIEW_LABELS[raw]
  if (mapped) return mapped
  if (field.fieldType?.toUpperCase() === 'PASSWORD' && /^saisissez/i.test(raw)) {
    return 'Mot de passe'
  }
  return raw
}

function findSlotFieldId(
  fieldIds: number[],
  isSlotField: (id: number) => boolean,
): number | null {
  for (const id of fieldIds) {
    if (isSlotField(id)) return id
  }
  return null
}

function shouldIncludeFieldRow(
  fieldId: number,
  config: ReviewConfig,
  options?: { isFieldVisible?: (fieldId: number) => boolean },
): boolean {
  if (config.visibleFieldIds != null && !config.visibleFieldIds.includes(fieldId)) {
    return false
  }
  if (!config.showHiddenFields && options?.isFieldVisible && !options.isFieldVisible(fieldId)) {
    return false
  }
  return true
}

function buildReviewRowsInPageOrder<TPage extends ReviewSourcePage>(params: {
  pages: TPage[]
  fieldIdsForPage: (page: TPage) => number[]
  getField: (id: number) => ReviewFieldLike | undefined
  isSlotField: (id: number) => boolean
  config: ReviewConfig
  answers?: Record<number, string>
  options?: { isFieldVisible?: (fieldId: number) => boolean }
}): ReviewRow[] {
  const { pages, fieldIdsForPage, getField, isSlotField, config, answers = {}, options } = params
  const rows: ReviewRow[] = []
  const seenFieldIds = new Set<number>()

  for (const page of pages) {
    if (page.type !== 'form' && page.type !== 'scheduling') continue

    const pageFieldIds = fieldIdsForPage(page)
    for (const id of pageFieldIds) {
      if (seenFieldIds.has(id)) continue
      if (isSlotField(id)) continue
      const field = getField(id)
      if (
        !field ||
        isDisplayLike(field.fieldType ?? undefined, field.uiComponent ?? undefined)
      ) {
        continue
      }
      if (!shouldIncludeFieldRow(id, config, options)) continue
      seenFieldIds.add(id)
      const formatted = formatReviewValue(answers[id])
      rows.push({
        kind: 'field',
        fieldId: id,
        label: reviewFieldDisplayLabel(field, page),
        value: formatted.value,
        unanswered: formatted.unanswered,
        sourcePageId: page.id,
      })
    }

    if (page.type === 'scheduling') {
      const slotId = findSlotFieldId(pageFieldIds, isSlotField)
      const formatted = formatReviewValue(
        slotId != null ? answers[slotId] : undefined,
      )
      rows.push({
        kind: 'scheduling',
        fieldId: slotId,
        label: schedulingPageReviewLabel(page),
        value: formatted.value,
        unanswered: formatted.unanswered,
        sourcePageId: page.id,
      })
    }
  }

  return rows
}

/** Champs collectés sur les pages formulaire (éditable). */
export function collectFormPageQuestions(pages: FormPage[]): FormQuestion[] {
  return pages
    .filter((page) => page.type === 'form')
    .flatMap((page) => page.questions)
    .filter((q) => !isDisplayLike(q.fieldType, q.uiComponent))
}

/**
 * Champs affichables en relecture (pages formulaire + champs custom planification).
 * Les créneaux techniques et les lignes planification sont gérés à part.
 */
export function collectReviewQuestions(pages: FormPage[]): FormQuestion[] {
  return pages.flatMap((page) => {
    if (page.type === 'form') {
      return page.questions.filter((q) => !isDisplayLike(q.fieldType, q.uiComponent))
    }
    if (page.type === 'scheduling') {
      return page.questions.filter(
        (q) => !isDisplayLike(q.fieldType, q.uiComponent) && !isSchedulingSlotField(q),
      )
    }
    return []
  })
}

/** Pages planification (une ligne Revoir chacune, indépendamment du champ créneau). */
export function collectReviewSchedulingPages(pages: FormPage[]): FormPage[] {
  return pages.filter((page) => page.type === 'scheduling')
}

export function buildReviewRowsFromQuestions(
  pages: FormPage[],
  config: ReviewConfig,
  answers?: Record<number, string>,
): ReviewRow[] {
  const byId = new Map<number, FormQuestion>()
  for (const page of pages) {
    for (const q of page.questions) {
      byId.set(q.id_question, q)
    }
  }
  return buildReviewRowsInPageOrder({
    pages,
    fieldIdsForPage: (page) => page.questions.map((q) => q.id_question),
    getField: (id) => byId.get(id),
    isSlotField: (id) => {
      const field = byId.get(id)
      return Boolean(field && isSchedulingSlotField(field))
    },
    config,
    answers,
  })
}

/** Runtime public (API fields + pages). */
export function buildReviewRowsFromPublicFields(
  pages: Array<{
    id: string
    type: string
    title?: string | null
    navLabel?: string | null
    description?: string | null
    fieldIds?: number[] | null
  }>,
  fields: Array<{
    id: number
    label: string
    fieldType: string
    uiComponent?: string | null
    settings?: { schedulingSlot?: boolean | null } | null
  }>,
  config: ReviewConfig,
  answers: Record<number, string>,
  options?: {
    isFieldVisible?: (fieldId: number) => boolean
  },
): ReviewRow[] {
  const byId = new Map(fields.map((f) => [f.id, f]))
  return buildReviewRowsInPageOrder({
    pages,
    fieldIdsForPage: (page) => page.fieldIds ?? [],
    getField: (id) => byId.get(id),
    isSlotField: (id) => {
      const field = byId.get(id)
      return Boolean(field && isSchedulingSlotField(field))
    },
    config,
    answers,
    options,
  })
}

export function getReviewConfigForPage(page: { reviewConfig?: unknown } | null | undefined): ReviewConfig {
  return normalizeReviewConfig(page?.reviewConfig)
}
