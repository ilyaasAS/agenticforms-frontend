import { Plus, X } from 'lucide-react'
import type { FieldSettings } from '../../../forms/types'
import {
  createEmptyTableRow,
  DEFAULT_TABLE_ADD_ROW,
  parseTableRows,
  resolveTableColumns,
  serializeTableRows,
  type TableColumnDef,
  type TableRow,
} from './tableField'
import { tableColumnTypeIcon, tableColumnTypeTone } from './tableColumnMeta'

type TableInputProps = {
  value: string
  settings: FieldSettings | null | undefined
  onChange: (value: string) => void
  textColor: string
  mutedColor: string
  borderColor: string
  inputBg: string
  editable?: boolean
  showEmptyPrompt?: boolean
  onRequestAddColumn?: () => void
  className?: string
  'aria-label'?: string
}

function CellInput({
  column,
  value,
  onChange,
  textColor,
  borderColor,
  inputBg,
  editable,
}: {
  column: TableColumnDef
  value: string
  onChange: (value: string) => void
  textColor: string
  borderColor: string
  inputBg: string
  editable: boolean
}) {
  const base =
    'w-full min-w-[120px] rounded-lg border bg-transparent px-2.5 py-2 text-sm outline-none'
  const style = {
    borderColor,
    backgroundColor: inputBg,
    color: textColor,
  }

  if (!editable) {
    if (column.columnType === 'EMAIL') {
      const Icon = tableColumnTypeIcon('EMAIL')
      return (
        <span className="inline-flex text-slate-400" aria-hidden>
          <Icon size={16} strokeWidth={2} />
        </span>
      )
    }
    return <span className="block min-h-[2.25rem]" />
  }

  if (column.columnType === 'DROPDOWN') {
    return (
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={base}
        style={style}
        aria-label={column.label}
      >
        <option value="">Sélectionner…</option>
        {(column.options ?? ['Option 1', 'Option 2']).map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    )
  }

  if (column.columnType === 'DATE') {
    return (
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={base}
        style={style}
        aria-label={column.label}
      />
    )
  }

  if (column.columnType === 'NUMBER') {
    return (
      <input
        type="number"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={base}
        style={style}
        aria-label={column.label}
      />
    )
  }

  return (
    <input
      type={column.columnType === 'EMAIL' ? 'email' : 'text'}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={base}
      style={style}
      placeholder={column.columnType === 'EMAIL' ? 'email@exemple.fr' : undefined}
      aria-label={column.label}
    />
  )
}

export function TableInput({
  value,
  settings,
  onChange,
  textColor,
  mutedColor,
  borderColor,
  inputBg,
  editable = true,
  showEmptyPrompt = true,
  onRequestAddColumn,
  className = '',
  'aria-label': ariaLabel = 'Tableau',
}: TableInputProps) {
  const columns = resolveTableColumns(settings)
  const rows = parseTableRows(value)
  const displayRows =
    rows.length > 0 ? rows : columns.length > 0 ? [createEmptyTableRow(columns)] : []

  function commitRows(next: TableRow[]) {
    onChange(serializeTableRows(next))
  }

  function updateCell(rowId: string, columnId: string, cellValue: string) {
    const base = rows.length > 0 ? rows : displayRows
    const next = base.map((row) =>
      row.id === rowId
        ? { ...row, values: { ...row.values, [columnId]: cellValue } }
        : row,
    )
    commitRows(next)
  }

  function addRow() {
    if (!editable || columns.length === 0) return
    const base = rows.length > 0 ? rows : displayRows
    commitRows([...base, createEmptyTableRow(columns)])
  }

  function removeRow(rowId: string) {
    if (!editable) return
    const base = rows.length > 0 ? rows : displayRows
    const next = base.filter((row) => row.id !== rowId)
    commitRows(next.length > 0 ? next : [])
  }

  if (columns.length === 0) {
    return (
      <div className={`w-full ${className}`} aria-label={ariaLabel}>
        {showEmptyPrompt ? (
          <div
            className="flex min-h-[140px] items-center justify-center rounded-xl border border-dashed px-4 py-8"
            style={{ borderColor }}
          >
            <button
              type="button"
              disabled={!editable && !onRequestAddColumn}
              onClick={() => onRequestAddColumn?.()}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium disabled:cursor-default"
              style={{ borderColor, color: textColor, backgroundColor: inputBg }}
            >
              <Plus size={14} strokeWidth={2.5} aria-hidden />
              Ajouter des colonnes
            </button>
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <div className={`w-full overflow-x-auto ${className}`} aria-label={ariaLabel}>
      <table
        className="min-w-full border-collapse overflow-hidden rounded-xl border"
        style={{ borderColor }}
      >
        <thead>
          <tr style={{ backgroundColor: inputBg }}>
            {columns.map((column) => {
              const Icon = tableColumnTypeIcon(column.columnType)
              return (
                <th
                  key={column.id}
                  className="border-b px-3 py-2.5 text-left text-sm font-semibold"
                  style={{
                    borderColor,
                    color: textColor,
                    width: column.width ?? undefined,
                    minWidth: column.width ?? 140,
                  }}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded ${tableColumnTypeTone(column.columnType)}`}
                    >
                      <Icon size={12} strokeWidth={2.5} aria-hidden />
                    </span>
                    {column.label}
                  </span>
                </th>
              )
            })}
            {editable ? <th className="w-10 border-b" style={{ borderColor }} /> : null}
          </tr>
        </thead>
        <tbody>
          {displayRows.map((row) => (
            <tr key={row.id}>
              {columns.map((column) => (
                <td
                  key={`${row.id}-${column.id}`}
                  className="border-b px-2 py-2 align-middle"
                  style={{ borderColor }}
                >
                  <CellInput
                    column={column}
                    value={row.values[column.id] ?? ''}
                    onChange={(cellValue) => updateCell(row.id, column.id, cellValue)}
                    textColor={textColor}
                    borderColor={borderColor}
                    inputBg={inputBg}
                    editable={editable}
                  />
                </td>
              ))}
              {editable ? (
                <td className="border-b px-1 py-2" style={{ borderColor }}>
                  <button
                    type="button"
                    onClick={() => removeRow(row.id)}
                    className="rounded-md p-1 opacity-60 hover:opacity-100"
                    aria-label="Supprimer la ligne"
                    style={{ color: mutedColor }}
                  >
                    <X size={14} strokeWidth={2} />
                  </button>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>

      {editable ? (
        <button
          type="button"
          onClick={addRow}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium"
          style={{ borderColor, color: textColor, backgroundColor: inputBg }}
        >
          <Plus size={14} strokeWidth={2.5} aria-hidden />
          {DEFAULT_TABLE_ADD_ROW}
        </button>
      ) : (
        <button
          type="button"
          disabled
          className="mt-3 inline-flex cursor-default items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium opacity-80"
          style={{ borderColor, color: textColor, backgroundColor: inputBg }}
        >
          <Plus size={14} strokeWidth={2.5} aria-hidden />
          {DEFAULT_TABLE_ADD_ROW}
        </button>
      )}
    </div>
  )
}
