import { apiRequest } from './client'
import type {
  CreateFormFieldPayload,
  CreateFormPayload,
  FormDetail,
  FormField,
  FormResults,
  FormSummary,
  InProgressSession,
  ReorderFormFieldsPayload,
  UpdateFormFieldPayload,
  UpdateFormPayload,
} from '../forms/types'
import type { PublicForm } from './publicFormApi'

function formsBase(workspaceId: number): string {
  return `/v1/workspaces/${workspaceId}/forms`
}

export function listForms(workspaceId: number): Promise<FormSummary[]> {
  return apiRequest<FormSummary[]>(formsBase(workspaceId))
}

export function getForm(workspaceId: number, formId: number): Promise<FormDetail> {
  return apiRequest<FormDetail>(`${formsBase(workspaceId)}/${formId}`)
}

export function createForm(
  workspaceId: number,
  payload: CreateFormPayload,
): Promise<FormDetail> {
  return apiRequest<FormDetail>(formsBase(workspaceId), {
    method: 'POST',
    body: payload,
  })
}

export function updateForm(
  workspaceId: number,
  formId: number,
  payload: UpdateFormPayload,
): Promise<FormDetail> {
  return apiRequest<FormDetail>(`${formsBase(workspaceId)}/${formId}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function publishForm(
  workspaceId: number,
  formId: number,
): Promise<FormDetail> {
  return apiRequest<FormDetail>(`${formsBase(workspaceId)}/${formId}/publish`, {
    method: 'POST',
  })
}

export function duplicateForm(
  workspaceId: number,
  formId: number,
): Promise<FormDetail> {
  return apiRequest<FormDetail>(`${formsBase(workspaceId)}/${formId}/duplicate`, {
    method: 'POST',
  })
}

export function getFormDraftPreview(
  workspaceId: number,
  formId: number,
): Promise<PublicForm> {
  return apiRequest<PublicForm>(`${formsBase(workspaceId)}/${formId}/draft-preview`)
}

export function deleteForm(workspaceId: number, formId: number): Promise<void> {
  return apiRequest<void>(`${formsBase(workspaceId)}/${formId}`, {
    method: 'DELETE',
  })
}

export function listFormFields(
  workspaceId: number,
  formId: number,
): Promise<FormField[]> {
  return apiRequest<FormField[]>(`${formsBase(workspaceId)}/${formId}/fields`)
}

export function createFormField(
  workspaceId: number,
  formId: number,
  payload: CreateFormFieldPayload,
): Promise<FormField> {
  return apiRequest<FormField>(`${formsBase(workspaceId)}/${formId}/fields`, {
    method: 'POST',
    body: payload,
  })
}

export function updateFormField(
  workspaceId: number,
  formId: number,
  fieldId: number,
  payload: UpdateFormFieldPayload,
): Promise<FormField> {
  return apiRequest<FormField>(
    `${formsBase(workspaceId)}/${formId}/fields/${fieldId}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
}

export function deleteFormField(
  workspaceId: number,
  formId: number,
  fieldId: number,
): Promise<void> {
  return apiRequest<void>(
    `${formsBase(workspaceId)}/${formId}/fields/${fieldId}`,
    {
      method: 'DELETE',
    },
  )
}

export function reorderFormFields(
  workspaceId: number,
  formId: number,
  payload: ReorderFormFieldsPayload,
): Promise<FormField[]> {
  return apiRequest<FormField[]>(
    `${formsBase(workspaceId)}/${formId}/fields/reorder`,
    {
      method: 'PUT',
      body: payload,
    },
  )
}

export function listFormSubmissions(
  workspaceId: number,
  formId: number,
): Promise<FormResults> {
  return apiRequest<FormResults>(`${formsBase(workspaceId)}/${formId}/submissions`)
}

export function listInProgressSessions(
  workspaceId: number,
  formId: number,
): Promise<InProgressSession[]> {
  return apiRequest<InProgressSession[]>(`${formsBase(workspaceId)}/${formId}/in-progress`)
}

export function setFormLoginPassword(
  workspaceId: number,
  formId: number,
  password: string,
): Promise<FormDetail> {
  return apiRequest<FormDetail>(`${formsBase(workspaceId)}/${formId}/login-password`, {
    method: 'POST',
    body: { password },
  })
}
