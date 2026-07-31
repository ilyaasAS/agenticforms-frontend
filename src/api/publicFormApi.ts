import { apiRequest } from './client'
import type {
  CalculationApi,
  FieldType,
  FormPageApi,
  FormStatus,
  LogicRuleApi,
} from '../forms/types'

export type PublicFormField = {
  id: number
  label: string
  fieldType: FieldType
  required: boolean
  displayOrder: number
  options: string[]
  placeholder: string | null
  uiComponent?: string | null
}

export type PublicForm = {
  id: number
  title: string
  description: string | null
  status: FormStatus
  fields: PublicFormField[]
  logicRules?: LogicRuleApi[]
  calculations?: CalculationApi[]
  pages?: FormPageApi[]
  updatedAt: string
}

export type SubmitFormPayload = {
  answers: Array<{ fieldId: number; value: string | null }>
  sessionId?: string
}

export type SubmissionResult = {
  id: number
  formId: number
  submittedAt: string
}

export type UpsertFormSessionPayload = {
  sessionId: string
  lastFieldId?: number | null
  answers: Array<{ fieldId: number; value: string | null }>
  status?: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED'
}

export type FormSessionResult = {
  sessionId: string
  formId: number
  lastFieldId: number | null
  status: string
  answers: Record<string, string | null>
  createdAt: string
  updatedAt: string
}

/** URL publique du formulaire (domaine courant, ex. http://localhost:5173/t/42). */
export function publicFormUrl(formId: number): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/t/${formId}`
  }
  return `http://localhost:5173/t/${formId}`
}

export function getPublicForm(formId: number): Promise<PublicForm> {
  return apiRequest<PublicForm>(`/v1/public/forms/${formId}`, { auth: false })
}

export function upsertPublicFormSession(
  formId: number,
  payload: UpsertFormSessionPayload,
): Promise<FormSessionResult> {
  return apiRequest<FormSessionResult>(`/v1/public/forms/${formId}/session`, {
    method: 'POST',
    body: payload,
    auth: false,
  })
}

export function submitPublicForm(
  formId: number,
  payload: SubmitFormPayload,
): Promise<SubmissionResult> {
  return apiRequest<SubmissionResult>(`/v1/public/forms/${formId}/submissions`, {
    method: 'POST',
    body: payload,
    auth: false,
  })
}

export function getOrCreatePublicSessionId(formId: number): string {
  const key = `af_form_session_${formId}`
  try {
    const existing = sessionStorage.getItem(key)
    if (existing && existing.trim()) {
      return existing.trim()
    }
    const created =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `s-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    sessionStorage.setItem(key, created)
    return created
  } catch {
    return `s-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  }
}

export function clearPublicSessionId(formId: number) {
  try {
    sessionStorage.removeItem(`af_form_session_${formId}`)
  } catch {
    // ignore
  }
}
