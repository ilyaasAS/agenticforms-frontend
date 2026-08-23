import type { CreateFormFieldPayload } from '../../../forms/types'
import type { FormQuestion } from '../../dashboard/forms/formData'
import { questionToCreateFieldPayload } from '../../../forms/formMapper'

export const FIELD_CLIPBOARD_KIND = 'agenticforms/field-v1' as const

/** Snapshot JSON d’un champ pour copy/paste Fillout-style (page formulaire). */
export type CopiedFieldData = {
  kind: typeof FIELD_CLIPBOARD_KIND
  field: Pick<
    FormQuestion,
    | 'texte_question'
    | 'type_question'
    | 'options'
    | 'required'
    | 'placeholder'
    | 'fieldType'
    | 'uiComponent'
    | 'settings'
  >
  copiedAt: string
}

export function buildCopiedFieldData(question: FormQuestion): CopiedFieldData {
  return {
    kind: FIELD_CLIPBOARD_KIND,
    field: {
      texte_question: question.texte_question,
      type_question: question.type_question,
      options: question.options ? [...question.options] : undefined,
      required: question.required,
      placeholder: question.placeholder,
      fieldType: question.fieldType,
      uiComponent: question.uiComponent,
      settings: question.settings ? { ...question.settings } : undefined,
    },
    copiedAt: new Date().toISOString(),
  }
}

export function parseCopiedFieldData(raw: string): CopiedFieldData | null {
  try {
    const parsed = JSON.parse(raw) as CopiedFieldData
    if (parsed?.kind !== FIELD_CLIPBOARD_KIND) return null
    if (!parsed.field?.type_question && !parsed.field?.fieldType) return null
    return parsed
  } catch {
    return null
  }
}

/** Fillout-style : sur le canvas, Cmd+C/V agit sur le champ entier même si le label est focus. */
export function shouldInterceptFieldClipboard(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return true
  if (target.closest('[role="dialog"]')) return false
  if (target.closest('[data-agent-chat-input]')) return false
  if (target.closest('[data-form-field-chrome]')) return true
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return false
  if (target.isContentEditable) return false
  return !target.closest('[contenteditable="true"]')
}

export function copiedFieldToCreatePayload(field: CopiedFieldData['field']): CreateFormFieldPayload {
  const question: FormQuestion = {
    id_question: 0,
    ordre: 0,
    ...field,
  }
  return questionToCreateFieldPayload(question)
}
