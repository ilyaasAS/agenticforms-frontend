import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_SUBFORM_LABEL = 'Tapez votre question ici'
export const DEFAULT_SUBFORM_BUTTON = 'Créer'
export const DEFAULT_SUBFORM_ENTRY_LABEL = 'Soumission'
export const DEFAULT_SUBFORM_ERROR = 'Veuillez créer au moins une soumission.'
export const EMPTY_ENTRY_LABEL = 'Sans réponse'

export type SubformEntryStatus = 'in_progress' | 'completed'

export type SubformEntry = {
  id: string
  status: SubformEntryStatus
  label: string
  answers: Record<string, string>
  submissionId?: number | null
}

export function resolveSubformFormId(
  settings: FieldSettings | null | undefined,
): number | null {
  const raw = settings?.subformFormId
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw
  const fromLinked = settings?.linkedFormIds
  if (Array.isArray(fromLinked) && fromLinked.length > 0) {
    const first = Number(fromLinked[0])
    if (Number.isFinite(first) && first > 0) return first
  }
  return null
}

export function resolveSubformPrimaryFieldId(
  settings: FieldSettings | null | undefined,
): number | null {
  const raw = settings?.primaryFieldId
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw
  return null
}

export function resolveSubformButtonText(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.subformButtonText?.trim() || DEFAULT_SUBFORM_BUTTON
}

export function resolveSubformSubmissionText(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.subformSubmissionText?.trim() || DEFAULT_SUBFORM_ENTRY_LABEL
}

export function resolveSubformMinEnabled(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.pickerMinEnabled === true
}

export function resolveSubformMaxEnabled(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.pickerMaxEnabled === true
}

export function resolveSubformMinCount(
  settings: FieldSettings | null | undefined,
): number {
  const raw = settings?.pickerMinCount
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1) {
    return Math.min(50, Math.round(raw))
  }
  return 1
}

export function resolveSubformMaxCount(
  settings: FieldSettings | null | undefined,
): number {
  const raw = settings?.pickerMaxCount
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1) {
    return Math.min(50, Math.round(raw))
  }
  return 10
}

export function resolveSubformErrorMessage(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.errorMessage?.trim() || DEFAULT_SUBFORM_ERROR
}

export function createSubformEntryId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `sf-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function parseSubformEntries(
  raw: string | null | undefined,
): SubformEntry[] {
  if (!raw?.trim()) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    const entries: SubformEntry[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue
      const row = item as Record<string, unknown>
      const id = typeof row.id === 'string' && row.id.trim() ? row.id.trim() : null
      if (!id) continue
      const status: SubformEntryStatus =
        row.status === 'completed' ? 'completed' : 'in_progress'
      const label =
        typeof row.label === 'string' && row.label.trim()
          ? row.label.trim()
          : EMPTY_ENTRY_LABEL
      const answers: Record<string, string> = {}
      if (row.answers && typeof row.answers === 'object' && !Array.isArray(row.answers)) {
        for (const [key, value] of Object.entries(row.answers as Record<string, unknown>)) {
          if (value == null) continue
          answers[key] = String(value)
        }
      }
      const submissionId =
        typeof row.submissionId === 'number' && Number.isFinite(row.submissionId)
          ? row.submissionId
          : null
      entries.push({ id, status, label, answers, submissionId })
    }
    return entries
  } catch {
    return []
  }
}

export function serializeSubformEntries(entries: SubformEntry[]): string {
  if (entries.length === 0) return ''
  return JSON.stringify(entries)
}

export function labelFromAnswers(
  answers: Record<string, string>,
  primaryFieldId: number | null,
): string {
  if (primaryFieldId != null) {
    const primary = answers[String(primaryFieldId)]?.trim()
    if (primary) return primary
  }
  for (const value of Object.values(answers)) {
    const trimmed = value?.trim()
    if (trimmed) return trimmed
  }
  return EMPTY_ENTRY_LABEL
}

export function countCompletedEntries(entries: SubformEntry[]): number {
  return entries.filter((entry) => entry.status === 'completed').length
}

export function isValidSubformValue(
  raw: string | null | undefined,
  settings: FieldSettings | null | undefined,
  required: boolean,
): boolean {
  const entries = parseSubformEntries(raw)
  const completed = countCompletedEntries(entries)
  if (required && completed < 1) return false
  if (resolveSubformMinEnabled(settings) && completed < resolveSubformMinCount(settings)) {
    return false
  }
  if (resolveSubformMaxEnabled(settings) && completed > resolveSubformMaxCount(settings)) {
    return false
  }
  return true
}
