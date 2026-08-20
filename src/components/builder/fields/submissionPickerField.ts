import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_PICKER_LABEL = 'Tapez votre question ici'
export const DEFAULT_ADD_BUTTON_TEXT = 'Ajouter'
export const DEFAULT_CHANGE_BUTTON_TEXT = 'Modifier'
export const DEFAULT_SEARCH_PLACEHOLDER = 'Rechercher une option...'
export const DEFAULT_PICKER_ERROR = 'Veuillez sélectionner une soumission.'
export const DEFAULT_PICKER_BUTTON_BG = '#ffffff'

export type SubmissionPickerItem = {
  submissionId: number
  formId: number
  label: string
}

export function resolveLinkedFormIds(
  settings: FieldSettings | null | undefined,
): number[] {
  const raw = settings?.linkedFormIds
  if (!Array.isArray(raw)) return []
  return raw
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id) && id > 0)
}

export function resolvePrimaryFieldId(
  settings: FieldSettings | null | undefined,
): number | null {
  const raw = settings?.primaryFieldId
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw
  return null
}

export function resolveDisplayFieldIds(
  settings: FieldSettings | null | undefined,
): number[] {
  const raw = settings?.displayFieldIds
  if (!Array.isArray(raw)) return []
  return raw
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id) && id > 0)
}

export function resolvePickerAllowMultiple(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.allowMultiple === true
}

export function resolveAddButtonText(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.pickerAddButtonText?.trim() || DEFAULT_ADD_BUTTON_TEXT
}

export function resolveChangeButtonText(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.pickerChangeButtonText?.trim() || DEFAULT_CHANGE_BUTTON_TEXT
}

export function resolveSearchPlaceholder(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.pickerSearchPlaceholder?.trim() || DEFAULT_SEARCH_PLACEHOLDER
}

export function resolvePickerButtonBg(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.pickerButtonBg?.trim() || DEFAULT_PICKER_BUTTON_BG
}

export function resolvePickerSortFieldId(
  settings: FieldSettings | null | undefined,
): number | null {
  const raw = settings?.pickerSortFieldId
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw
  return null
}

export function resolvePickerSortDirection(
  settings: FieldSettings | null | undefined,
): 'asc' | 'desc' {
  return settings?.pickerSortDirection === 'desc' ? 'desc' : 'asc'
}

export function resolvePickerMinEnabled(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.pickerMinEnabled === true
}

export function resolvePickerMaxEnabled(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.pickerMaxEnabled === true
}

export function resolvePickerMinCount(
  settings: FieldSettings | null | undefined,
): number {
  const raw = settings?.pickerMinCount
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1) {
    return Math.min(100, Math.round(raw))
  }
  return 1
}

export function resolvePickerMaxCount(
  settings: FieldSettings | null | undefined,
): number {
  const raw = settings?.pickerMaxCount
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1) {
    return Math.min(100, Math.round(raw))
  }
  return 10
}

export function resolveAllowCreateEntries(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.allowCreateEntries === true
}

export function resolvePickerErrorMessage(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.errorMessage?.trim() || DEFAULT_PICKER_ERROR
}

export function parsePickerSelection(
  raw: string | null | undefined,
): SubmissionPickerItem[] {
  if (!raw?.trim()) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    const items: SubmissionPickerItem[] = []
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue
      const row = entry as Record<string, unknown>
      const submissionId = Number(row.submissionId)
      const formId = Number(row.formId)
      const label = typeof row.label === 'string' ? row.label : String(submissionId)
      if (!Number.isFinite(submissionId) || submissionId <= 0) continue
      if (!Number.isFinite(formId) || formId <= 0) continue
      items.push({ submissionId, formId, label })
    }
    return items
  } catch {
    return []
  }
}

export function serializePickerSelection(items: SubmissionPickerItem[]): string {
  if (items.length === 0) return ''
  return JSON.stringify(items)
}

export function isValidPickerValue(
  raw: string | null | undefined,
  settings: FieldSettings | null | undefined,
  required: boolean,
): boolean {
  const items = parsePickerSelection(raw)
  if (items.length === 0) return !required
  const allowMultiple = resolvePickerAllowMultiple(settings)
  if (!allowMultiple && items.length > 1) return false
  if (resolvePickerMinEnabled(settings) && items.length < resolvePickerMinCount(settings)) {
    return false
  }
  if (resolvePickerMaxEnabled(settings) && items.length > resolvePickerMaxCount(settings)) {
    return false
  }
  return true
}
