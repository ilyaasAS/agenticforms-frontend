import type { FormPage, FormQuestion } from '../../dashboard/forms/formData'

export const PAGE_CLIPBOARD_KIND = 'agenticforms/page-v1' as const

/** Snapshot JSON d’une page (structure + champs) pour copy/paste Fillout-style. */
export type CopiedPageData = {
  kind: typeof PAGE_CLIPBOARD_KIND
  page: FormPage
  copiedAt: string
}

export function createUniquePageId(type: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${type}-${crypto.randomUUID()}`
  }
  return `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function deepClonePage(page: FormPage): FormPage {
  return {
    ...page,
    questions: page.questions.map((question: FormQuestion) => ({
      ...question,
      options: question.options ? [...question.options] : undefined,
      settings: question.settings ? { ...question.settings } : undefined,
    })),
  }
}

export function buildCopiedPageData(page: FormPage): CopiedPageData {
  return {
    kind: PAGE_CLIPBOARD_KIND,
    page: deepClonePage(page),
    copiedAt: new Date().toISOString(),
  }
}

export function parseCopiedPageData(raw: string): CopiedPageData | null {
  try {
    const parsed = JSON.parse(raw) as CopiedPageData
    if (parsed?.kind !== PAGE_CLIPBOARD_KIND || !parsed.page?.id || !parsed.page?.type) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

/** True si le focus est dans un champ éditable (ne pas intercepter Cmd+V). */
export function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  return Boolean(target.closest('[contenteditable="true"]'))
}

export function cloneQuestionsForPaste(questions: FormQuestion[]): FormQuestion[] {
  return questions.map((question: FormQuestion) => ({
    ...question,
    options: question.options ? [...question.options] : undefined,
    settings: question.settings ? { ...question.settings } : undefined,
  }))
}
