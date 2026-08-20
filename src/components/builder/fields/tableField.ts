import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_TABLE_LABEL = 'Tapez votre question ici'
export const DEFAULT_TABLE_ERROR = 'Veuillez remplir le tableau.'
export const DEFAULT_TABLE_ADD_ROW = 'Ajouter'

export type TableColumnType = 'TEXT' | 'EMAIL' | 'DATE' | 'DROPDOWN' | 'NUMBER'

export type TableColumnDef = {
  id: string
  label: string
  columnType: TableColumnType
  options?: string[] | null
  width?: number | null
}

export type TableRow = {
  id: string
  values: Record<string, string>
}

export const TABLE_COLUMN_TYPE_OPTIONS: Array<{
  value: TableColumnType
  label: string
}> = [
  { value: 'TEXT', label: 'Réponse courte' },
  { value: 'EMAIL', label: 'Saisie par e-mail' },
  { value: 'DATE', label: 'Sélecteur de date' },
  { value: 'DROPDOWN', label: 'Dérouler' },
  { value: 'NUMBER', label: 'Nombre' },
]

export function createTableColumnId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `col-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function createTableRowId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `row-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function resolveTableColumns(
  settings: FieldSettings | null | undefined,
): TableColumnDef[] {
  const raw = settings?.tableColumns
  if (!Array.isArray(raw)) return []
  const columns: TableColumnDef[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : null
    const label = typeof item.label === 'string' ? item.label.trim() : ''
    const columnType = normalizeColumnType(item.columnType)
    if (!id || !label) continue
    const options = Array.isArray(item.options)
      ? item.options.filter((opt): opt is string => typeof opt === 'string')
      : columnType === 'DROPDOWN'
        ? ['Option 1', 'Option 2']
        : null
    const width =
      typeof item.width === 'number' && Number.isFinite(item.width)
        ? Math.max(80, Math.round(item.width))
        : null
    columns.push({ id, label, columnType, options, width })
  }
  return columns
}

function normalizeColumnType(raw: unknown): TableColumnType {
  const value = String(raw ?? 'TEXT').toUpperCase()
  if (value === 'EMAIL') return 'EMAIL'
  if (value === 'DATE') return 'DATE'
  if (value === 'DROPDOWN' || value === 'SELECT') return 'DROPDOWN'
  if (value === 'NUMBER') return 'NUMBER'
  return 'TEXT'
}

export function resolveTableErrorMessage(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.errorMessage?.trim() || DEFAULT_TABLE_ERROR
}

export function parseTableRows(raw: string | null | undefined): TableRow[] {
  if (!raw?.trim()) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    const rows: TableRow[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue
      const row = item as Record<string, unknown>
      const id =
        typeof row.id === 'string' && row.id.trim()
          ? row.id.trim()
          : createTableRowId()
      const values: Record<string, string> = {}
      const source =
        row.values && typeof row.values === 'object' && !Array.isArray(row.values)
          ? (row.values as Record<string, unknown>)
          : row
      for (const [key, value] of Object.entries(source)) {
        if (key === 'id' || key === 'values') continue
        if (value == null) continue
        values[key] = String(value)
      }
      rows.push({ id, values })
    }
    return rows
  } catch {
    return []
  }
}

export function serializeTableRows(rows: TableRow[]): string {
  if (rows.length === 0) return ''
  return JSON.stringify(
    rows.map((row) => ({
      id: row.id,
      values: row.values,
    })),
  )
}

export function createEmptyTableRow(columns: TableColumnDef[]): TableRow {
  const values: Record<string, string> = {}
  for (const column of columns) values[column.id] = ''
  return { id: createTableRowId(), values }
}

export function isTableRowEmpty(row: TableRow, columns: TableColumnDef[]): boolean {
  return columns.every((column) => !row.values[column.id]?.trim())
}

export function isValidTableValue(
  raw: string | null | undefined,
  settings: FieldSettings | null | undefined,
  required: boolean,
): boolean {
  const columns = resolveTableColumns(settings)
  if (columns.length === 0) return !required
  const rows = parseTableRows(raw).filter((row) => !isTableRowEmpty(row, columns))
  if (required && rows.length === 0) return false
  for (const row of rows) {
    for (const column of columns) {
      const cell = row.values[column.id]?.trim() ?? ''
      if (!cell) {
        if (required) return false
        continue
      }
      if (column.columnType === 'EMAIL' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cell)) {
        return false
      }
      if (column.columnType === 'NUMBER' && !Number.isFinite(Number(cell.replace(',', '.')))) {
        return false
      }
    }
  }
  return true
}
