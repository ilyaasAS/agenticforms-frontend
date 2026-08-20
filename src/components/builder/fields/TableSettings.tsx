import { useEffect, useState } from 'react'
import { GripVertical, X } from 'lucide-react'
import type { FieldSettings } from '../../../forms/types'
import { SettingsReferenceField } from '../logic/SettingsReferenceField'
import {
  createTableColumnId,
  resolveTableColumns,
  TABLE_COLUMN_TYPE_OPTIONS,
  type TableColumnDef,
  type TableColumnType,
} from './tableField'
import { tableColumnTypeIcon, tableColumnTypeTone } from './tableColumnMeta'

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        checked ? 'bg-[#2563eb]' : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

function FieldInput({
  label,
  value,
  onChange,
  live = false,
  hint,
  withReference = true,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  live?: boolean
  hint?: string
  withReference?: boolean
}) {
  return (
    <SettingsReferenceField
      label={label}
      value={value}
      onChange={onChange}
      hint={hint}
      live={live}
      withReference={withReference}
    />
  )
}

function CreateColumnModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean
  onClose: () => void
  onCreate: (column: TableColumnDef) => void
}) {
  const [columnType, setColumnType] = useState<TableColumnType>('TEXT')
  const [label, setLabel] = useState('Question 1')
  const [typeOpen, setTypeOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    setColumnType('TEXT')
    setLabel('Question 1')
    setTypeOpen(false)
  }, [open])

  if (!open) return null

  const SelectedIcon = tableColumnTypeIcon(columnType)
  const selectedMeta = TABLE_COLUMN_TYPE_OPTIONS.find((item) => item.value === columnType)

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4">
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Créer une nouvelle colonne"
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            Créer une nouvelle colonne
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
            aria-label="Fermer"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <p className="mb-1 text-sm font-medium text-slate-800">Type</p>
            <div className="relative">
              <button
                type="button"
                onClick={() => setTypeOpen((current) => !current)}
                className="flex w-full items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-left text-sm text-slate-900"
              >
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded ${tableColumnTypeTone(columnType)}`}
                >
                  <SelectedIcon size={14} strokeWidth={2.5} aria-hidden />
                </span>
                <span className="flex-1">{selectedMeta?.label ?? 'Réponse courte'}</span>
                <span className="text-slate-400">▾</span>
              </button>
              {typeOpen ? (
                <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                  {TABLE_COLUMN_TYPE_OPTIONS.map((option) => {
                    const Icon = tableColumnTypeIcon(option.value)
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setColumnType(option.value)
                          setTypeOpen(false)
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
                      >
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded ${tableColumnTypeTone(option.value)}`}
                        >
                          <Icon size={14} strokeWidth={2.5} aria-hidden />
                        </span>
                        {option.label}
                      </button>
                    )
                  })}
                </div>
              ) : null}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-800">Étiquette</span>
            <input
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
            />
          </label>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            disabled={!label.trim()}
            onClick={() => {
              const trimmed = label.trim()
              if (!trimmed) return
              onCreate({
                id: createTableColumnId(),
                label: trimmed,
                columnType,
                options:
                  columnType === 'DROPDOWN' ? ['Option 1', 'Option 2'] : null,
                width: null,
              })
              onClose()
            }}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            Créer
          </button>
        </div>
      </div>
    </div>
  )
}

export function TableBasicSettings({
  settings,
  required,
  onPatchSettings,
  onPatchRequired,
  addColumnSignal = 0,
}: {
  settings: FieldSettings
  required: boolean
  onPatchSettings: (partial: Partial<FieldSettings>) => void
  onPatchRequired: (required: boolean) => void
  /** Incrémente pour ouvrir le modal depuis le canvas. */
  addColumnSignal?: number
}) {
  const columns = resolveTableColumns(settings)
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    if (addColumnSignal > 0) setModalOpen(true)
  }, [addColumnSignal])

  function commitColumns(next: TableColumnDef[]) {
    onPatchSettings({ tableColumns: next })
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-medium text-slate-800">Étiquette</p>
        <p className="mt-0.5 text-xs text-slate-500">
          Cliquez sur le texte de la page pour le modifier
        </p>
      </div>

      <FieldInput
        label="Légende"
        live
        value={settings.caption ?? ''}
        onChange={(value) => onPatchSettings({ caption: value })}
      />

      <div>
        <p className="mb-2 text-sm font-medium text-slate-800">Colonnes</p>
        <div className="space-y-1.5">
          {columns.map((column, index) => {
            const Icon = tableColumnTypeIcon(column.columnType)
            return (
              <div
                key={column.id}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2"
              >
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded ${tableColumnTypeTone(column.columnType)}`}
                >
                  <Icon size={14} strokeWidth={2.5} aria-hidden />
                </span>
                <input
                  value={column.label}
                  onChange={(event) => {
                    const next = columns.map((item, itemIndex) =>
                      itemIndex === index
                        ? { ...item, label: event.target.value }
                        : item,
                    )
                    commitColumns(next)
                  }}
                  className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none"
                  aria-label={`Libellé colonne ${index + 1}`}
                />
                <button
                  type="button"
                  onClick={() => commitColumns(columns.filter((item) => item.id !== column.id))}
                  className="rounded-md p-1 text-slate-400 hover:text-rose-500"
                  aria-label="Supprimer la colonne"
                >
                  <X size={14} strokeWidth={2} />
                </button>
                <span className="text-slate-300" aria-hidden>
                  <GripVertical size={14} strokeWidth={2} />
                </span>
              </div>
            )
          })}
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="mt-2 inline-flex w-full items-center justify-center rounded-xl bg-slate-900 px-3 py-2.5 text-sm font-semibold text-white"
        >
          + Ajouter une colonne
        </button>
        <div className="mt-3">
          <p className="text-sm font-medium text-slate-800">Taille de la colonne</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Faites glisser les bordures de la colonne pour redimensionner
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-800">Requis</p>
        <ToggleSwitch label="Requis" checked={required} onChange={onPatchRequired} />
      </div>

      <CreateColumnModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreate={(column) => commitColumns([...columns, column])}
      />
    </div>
  )
}

export function TableValidationSettings({
  settings,
  onPatchSettings,
}: {
  settings: FieldSettings
  onPatchSettings: (partial: Partial<FieldSettings>) => void
}) {
  return (
    <FieldInput
      label="Message d'erreur"
      hint="Affiché si le tableau est invalide ou incomplet."
      value={settings.errorMessage ?? ''}
      onChange={(value) => onPatchSettings({ errorMessage: value })}
    />
  )
}
