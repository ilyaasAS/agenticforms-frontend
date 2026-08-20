import { apiRequest } from './client'
import type {
  CalculationApi,
  FieldSettings,
  FieldType,
  FormPageApi,
  FormStatus,
  LogicRuleApi,
  ProgressBarConfigApi,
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
  settings?: FieldSettings | null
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
  themeId?: string | null
  progressBar?: ProgressBarConfigApi | null
  updatedAt: string
}

export type SubmitFormPayload = {
  answers: Array<{ fieldId: number; value: string | null }>
  sessionId?: string
  urlParams?: Record<string, string>
  /** E-mail vérifié sur la page Connexion (si applicable). */
  respondentEmail?: string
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
  respondentEmail?: string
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

export type PublicPickerRecord = {
  submissionId: number
  formId: number
  label: string
  fields?: Array<{ label: string; value: string }>
}

export type PublicPickerRecordsResponse = {
  records: PublicPickerRecord[]
}

export function listPublicPickerRecords(
  formId: number,
  fieldId: number,
): Promise<PublicPickerRecordsResponse> {
  return apiRequest<PublicPickerRecordsResponse>(
    `/v1/public/forms/${formId}/fields/${fieldId}/records`,
    { auth: false },
  )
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

export function setPublicSessionId(formId: number, sessionId: string) {
  try {
    sessionStorage.setItem(`af_form_session_${formId}`, sessionId.trim())
  } catch {
    // ignore
  }
}

export type FormLoginResumeStatus = {
  showResumePrompt: boolean
  submissionBlocked: boolean
  singleSubmissionLimit: boolean
  allowEditResponses: boolean
  allowNewSubmission: boolean
  limitTitle: string | null
  limitSubtitle: string | null
  hasInProgressSession: boolean
  inProgressSessionId: string | null
  inProgressLastFieldId: number | null
  inProgressUpdatedAt: string | null
  inProgressAnswers: Record<string, string>
  hasCompletedSubmission: boolean
  completedSubmissionId: number | null
  completedSubmittedAt: string | null
  completedAnswers: Record<string, string>
}

export function checkFormLoginResumeStatus(
  formId: number,
  email: string,
): Promise<FormLoginResumeStatus> {
  return apiRequest<FormLoginResumeStatus>(`/v1/public/forms/${formId}/login/resume-status`, {
    method: 'POST',
    body: { email: email.trim().toLowerCase() },
    auth: false,
  })
}

export function abandonFormLoginProgress(formId: number, email: string): Promise<void> {
  return apiRequest<void>(`/v1/public/forms/${formId}/login/abandon-progress`, {
    method: 'POST',
    body: { email: email.trim().toLowerCase() },
    auth: false,
  })
}

export function sendFormLoginCode(formId: number, email: string): Promise<void> {
  return apiRequest<void>(`/v1/public/forms/${formId}/login/send-code`, {
    method: 'POST',
    body: { email },
    auth: false,
  })
}

export function verifyFormLoginCode(
  formId: number,
  email: string,
  code: string,
): Promise<{ verified: boolean; email: string }> {
  return apiRequest<{ verified: boolean; email: string }>(
    `/v1/public/forms/${formId}/login/verify`,
    {
      method: 'POST',
      body: { email, code },
      auth: false,
    },
  )
}

export function verifyFormLoginPassword(
  formId: number,
  password: string,
): Promise<{ verified: boolean }> {
  return apiRequest<{ verified: boolean }>(`/v1/public/forms/${formId}/login/verify-password`, {
    method: 'POST',
    body: { password },
    auth: false,
  })
}
