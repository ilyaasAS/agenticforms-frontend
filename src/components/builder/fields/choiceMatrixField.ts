import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_MATRIX_LABEL = 'Tapez votre question ici'
export const DEFAULT_MATRIX_ROWS = ['Ligne 1', 'Ligne 2', 'Ligne 3']
export const DEFAULT_MATRIX_COLUMNS = ['Col 1', 'Col 2', 'Col 3']

export function resolveMatrixRows(
  options: string[] | null | undefined,
): string[] {
  return options?.length ? options : DEFAULT_MATRIX_ROWS
}

export function resolveMatrixColumns(
  settings: FieldSettings | null | undefined,
): string[] {
  const cols = settings?.matrixColumns
  return cols?.length ? cols : DEFAULT_MATRIX_COLUMNS
}

export function allowMatrixMultiple(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.allowMultiple === true
}

export type MatrixAnswer = Record<string, string | string[]>

export function parseMatrixAnswer(raw: string | null | undefined): MatrixAnswer {
  if (!raw?.trim()) return {}
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const result: MatrixAnswer = {}
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'string') {
        result[key] = value
      } else if (Array.isArray(value)) {
        result[key] = value.filter((item): item is string => typeof item === 'string')
      }
    }
    return result
  } catch {
    return {}
  }
}

export function serializeMatrixAnswer(answer: MatrixAnswer): string {
  const cleaned: MatrixAnswer = {}
  for (const [row, value] of Object.entries(answer)) {
    if (Array.isArray(value)) {
      const next = value.map((item) => item.trim()).filter(Boolean)
      if (next.length > 0) cleaned[row] = next
    } else if (value?.trim()) {
      cleaned[row] = value.trim()
    }
  }
  return Object.keys(cleaned).length > 0 ? JSON.stringify(cleaned) : ''
}

export function isMatrixRowComplete(
  row: string,
  answer: MatrixAnswer,
  multi: boolean,
): boolean {
  const value = answer[row]
  if (multi) {
    return Array.isArray(value) ? value.length > 0 : Boolean(value?.trim())
  }
  return typeof value === 'string' ? Boolean(value.trim()) : Array.isArray(value) && value.length > 0
}

export function isMatrixAnswerComplete(
  rows: string[],
  answer: MatrixAnswer,
  multi: boolean,
): boolean {
  return rows.every((row) => isMatrixRowComplete(row, answer, multi))
}
