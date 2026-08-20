import type { FormPage, FormQuestion } from '../../dashboard/forms/formData'
import { isSchedulingSlotField } from '../scheduling/schedulingMeta'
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

/** Champs collectés sur les pages formulaire (éditable). */
export function collectFormPageQuestions(pages: FormPage[]): FormQuestion[] {
  return pages
    .filter((page) => page.type === 'form')
    .flatMap((page) => page.questions)
    .filter((q) => !isDisplayLike(q.fieldType, q.uiComponent))
}

/** Champs affichables en relecture (pages formulaire + réservation). */
export function collectReviewQuestions(pages: FormPage[]): FormQuestion[] {
  return pages
    .filter((page) => page.type === 'form' || page.type === 'scheduling')
    .flatMap((page) => page.questions)
    .filter((q) => !isDisplayLike(q.fieldType, q.uiComponent))
}

export function buildReviewRowsFromQuestions(
  pages: FormPage[],
  config: ReviewConfig,
  answers?: Record<number, string>,
): ReviewRow[] {
  const ownerByField = new Map<number, string>()
  const assignedSlotIds = new Set<number>()
  for (const page of pages) {
    if (page.type !== 'form' && page.type !== 'scheduling') continue
    for (const q of page.questions) {
      ownerByField.set(q.id_question, page.id)
      if (page.type === 'scheduling' && isSchedulingSlotField(q)) {
        assignedSlotIds.add(q.id_question)
      }
    }
  }

  let questions = collectReviewQuestions(pages).filter((q) => {
    if (isSchedulingSlotField(q) && !assignedSlotIds.has(q.id_question)) return false
    return true
  })
  if (config.visibleFieldIds != null) {
    const allow = new Set(config.visibleFieldIds)
    questions = questions.filter((q) => allow.has(q.id_question))
  }

  const orderedIds: number[] = []
  const seen = new Set<number>()
  for (const page of pages) {
    if (page.type !== 'form' && page.type !== 'scheduling') continue
    for (const q of page.questions) {
      if (seen.has(q.id_question)) continue
      if (!questions.some((item) => item.id_question === q.id_question)) continue
      seen.add(q.id_question)
      orderedIds.push(q.id_question)
    }
  }

  const byId = new Map(questions.map((q) => [q.id_question, q]))
  return orderedIds.map((id) => {
    const q = byId.get(id)
    const formatted = formatReviewValue(answers?.[q?.id_question ?? id])
    return {
      fieldId: id,
      label: q?.texte_question || `Champ ${id}`,
      value: formatted.value,
      unanswered: formatted.unanswered,
      sourcePageId: ownerByField.get(id) ?? null,
    }
  })
}

/** Runtime public (API fields + pages). */
export function buildReviewRowsFromPublicFields(
  pages: Array<{ id: string; type: string; fieldIds?: number[] | null }>,
  fields: Array<{
    id: number
    label: string
    fieldType: string
    uiComponent?: string | null
  }>,
  config: ReviewConfig,
  answers: Record<number, string>,
  options?: {
    isFieldVisible?: (fieldId: number) => boolean
  },
): ReviewRow[] {
  const byId = new Map(fields.map((f) => [f.id, f]))
  const ownerByField = new Map<number, string>()
  const assignedSlotIds = new Set<number>()
  for (const page of pages) {
    if (page.type !== 'form' && page.type !== 'scheduling') continue
    for (const id of page.fieldIds ?? []) {
      ownerByField.set(id, page.id)
      const field = byId.get(id)
      if (page.type === 'scheduling' && field && isSchedulingSlotField(field)) {
        assignedSlotIds.add(id)
      }
    }
  }

  let list = fields.filter((f) => {
    if (isDisplayLike(f.fieldType, f.uiComponent)) return false
    if (isSchedulingSlotField(f) && !assignedSlotIds.has(f.id)) return false
    return true
  })

  if (config.visibleFieldIds != null) {
    const allow = new Set(config.visibleFieldIds)
    list = list.filter((f) => allow.has(f.id))
  }

  if (!config.showHiddenFields && options?.isFieldVisible) {
    list = list.filter((f) => options.isFieldVisible!(f.id))
  }

  // Ordre = pages formulaire, puis champs de réservation (hors créneaux fantômes).
  const orderedIds: number[] = []
  const seen = new Set<number>()
  for (const page of pages) {
    if (page.type !== 'form' && page.type !== 'scheduling') continue
    for (const id of page.fieldIds ?? []) {
      if (seen.has(id)) continue
      if (!list.some((f) => f.id === id)) continue
      seen.add(id)
      orderedIds.push(id)
    }
  }
  return orderedIds.map((id) => {
    const field = byId.get(id)
    const formatted = formatReviewValue(answers[id])
    return {
      fieldId: id,
      label: field?.label || `Champ ${id}`,
      value: formatted.value,
      unanswered: formatted.unanswered,
      sourcePageId: ownerByField.get(id) ?? null,
    }
  })
}

export function getReviewConfigForPage(page: { reviewConfig?: unknown } | null | undefined): ReviewConfig {
  return normalizeReviewConfig(page?.reviewConfig)
}
