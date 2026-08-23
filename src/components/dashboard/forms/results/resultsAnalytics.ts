import type { FormResultsField, FormSubmissionRow } from '../../../../forms/types'
import { parseApiDate } from '../../../../forms/types'
import {
  formatSchedulingBookingDisplay,
  isSchedulingSlotField,
} from '../../../builder/scheduling/schedulingMeta'

export type ResultsTab = 'submissions' | 'in_progress' | 'summary' | 'analytics'

export function answerFor(row: FormSubmissionRow, fieldId: number): string {
  const value = row.answers[String(fieldId)]
  if (value == null || value === '') return ''
  return value
}

export function formatAnswerForDisplay(field: FormResultsField, value: string): string {
  const raw = value.trim()
  if (!raw) return ''
  if (isSchedulingSlotField(field) || raw.startsWith('{')) {
    return formatSchedulingBookingDisplay(raw) ?? raw
  }
  return raw
}

export function formatSubmittedAt(iso: string): string {
  const date = parseApiDate(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date)
}

export function dayKey(iso: string): string {
  const date = parseApiDate(iso)
  if (Number.isNaN(date.getTime())) return ''
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatDayLabel(key: string): string {
  const date = parseApiDate(`${key}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return key
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date)
}

/** Soumissions agrégées par jour (fenêtre glissante 14 jours). */
export function buildSubmissionsOverTime(
  submissions: FormSubmissionRow[],
  days = 14,
): Array<{ day: string; label: string; count: number }> {
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  const buckets = new Map<string, number>()

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    buckets.set(`${y}-${m}-${day}`, 0)
  }

  for (const row of submissions) {
    const key = dayKey(row.submittedAt)
    if (!key || !buckets.has(key)) continue
    buckets.set(key, (buckets.get(key) ?? 0) + 1)
  }

  return [...buckets.entries()].map(([day, count]) => ({
    day,
    label: formatDayLabel(day),
    count,
  }))
}

export function isChoiceField(fieldType?: string): boolean {
  return (
    fieldType === 'SINGLE_CHOICE'
    || fieldType === 'MULTIPLE_CHOICE'
    || fieldType === 'CHECKBOX'
    || fieldType === 'RATING'
  )
}

export function isTextLikeField(fieldType?: string): boolean {
  return (
    !fieldType
    || fieldType === 'TEXT'
    || fieldType === 'TEXTAREA'
    || fieldType === 'EMAIL'
    || fieldType === 'NUMBER'
    || fieldType === 'DATE'
  )
}

export type ChoiceBreakdown = {
  option: string
  count: number
  percent: number
}

export function buildChoiceBreakdown(
  field: FormResultsField,
  submissions: FormSubmissionRow[],
): ChoiceBreakdown[] {
  const counts = new Map<string, number>()
  const options =
    field.options && field.options.length > 0
      ? field.options
      : field.fieldType === 'RATING'
        ? ['1', '2', '3', '4', '5']
        : []

  for (const option of options) {
    counts.set(option, 0)
  }

  let answered = 0
  for (const row of submissions) {
    const raw = answerFor(row, field.id).trim()
    if (!raw) continue
    answered += 1
    const parts =
      field.fieldType === 'MULTIPLE_CHOICE' || field.fieldType === 'CHECKBOX'
        ? raw.split(/\s*,\s*/).filter(Boolean)
        : [raw]
    for (const part of parts) {
      counts.set(part, (counts.get(part) ?? 0) + 1)
    }
  }

  const entries = [...counts.entries()]
  if (entries.length === 0) return []

  return entries
    .map(([option, count]) => ({
      option,
      count,
      percent: answered > 0 ? Math.round((count * 1000) / answered) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count)
}

export function latestTextAnswers(
  field: FormResultsField,
  submissions: FormSubmissionRow[],
  limit = 5,
): Array<{ id: number; value: string; submittedAt: string }> {
  return submissions
    .map((row) => ({
      id: row.id,
      value: formatAnswerForDisplay(field, answerFor(row, field.id).trim()),
      submittedAt: row.submittedAt,
    }))
    .filter((item) => item.value.length > 0)
    .slice(0, limit)
}

/** Nombre de soumissions complètes ayant une réponse non vide pour ce champ. */
export function countAnsweredSubmissions(
  field: FormResultsField,
  submissions: FormSubmissionRow[],
): number {
  return submissions.filter((row) => answerFor(row, field.id).trim().length > 0).length
}

export type FunnelStep = {
  key: string
  label: string
  count: number
  percentOfViews: number
  dropOffFromPrevious: number | null
}

/** Funnel estimé : vues → réponses par question → soumissions complètes. */
export function buildDropOffFunnel(
  viewCount: number,
  fields: FormResultsField[],
  submissions: FormSubmissionRow[],
): FunnelStep[] {
  const views = Math.max(viewCount, submissions.length)
  const steps: FunnelStep[] = [
    {
      key: 'views',
      label: 'Ouverture',
      count: views,
      percentOfViews: views > 0 ? 100 : 0,
      dropOffFromPrevious: null,
    },
  ]

  let previous = views
  fields.forEach((field, index) => {
    const answered = submissions.filter((row) => answerFor(row, field.id).trim().length > 0)
      .length
    const dropOff =
      previous > 0 ? Math.round(((previous - answered) * 1000) / previous) / 10 : null
    steps.push({
      key: `field-${field.id}`,
      label: `Q${index + 1}. ${field.label}`,
      count: answered,
      percentOfViews: views > 0 ? Math.round((answered * 1000) / views) / 10 : 0,
      dropOffFromPrevious: dropOff,
    })
    previous = answered
  })

  const completed = submissions.length
  const dropOff =
    previous > 0 ? Math.round(((previous - completed) * 1000) / previous) / 10 : null
  steps.push({
    key: 'completed',
    label: 'Soumission finale',
    count: completed,
    percentOfViews: views > 0 ? Math.round((completed * 1000) / views) / 10 : 0,
    dropOffFromPrevious: dropOff,
  })

  return steps
}

export function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function buildCsv(fields: FormResultsField[], rows: FormSubmissionRow[]): string {
  const showRespondentEmail = rows.some((row) => row.respondentEmail?.trim())
  const headers = [
    'Date de soumission',
    ...(showRespondentEmail ? ['E-mail connexion'] : []),
    ...fields.map((field) =>
      field.removed ? `${field.label} (retiré)` : field.label,
    ),
  ]
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) =>
      [
        formatSubmittedAt(row.submittedAt),
        ...(showRespondentEmail ? [row.respondentEmail?.trim() || ''] : []),
        ...fields.map((field) => formatAnswerForDisplay(field, answerFor(row, field.id))),
      ]
        .map(escapeCsvCell)
        .join(','),
    ),
  ]
  return `\uFEFF${lines.join('\n')}`
}

export function downloadCsv(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export function publicResultsShareUrl(formId: number): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/dashboard/forms/${formId}/results`
  }
  return `http://localhost:5173/dashboard/forms/${formId}/results`
}
