import { useMemo, useState } from 'react'
import { Info, Plus, Search, X } from 'lucide-react'
import type { FieldSettings } from '../../../forms/types'
import {
  parsePickerSelection,
  resolveAddButtonText,
  resolveChangeButtonText,
  resolveLinkedFormIds,
  resolvePickerAllowMultiple,
  resolvePickerButtonBg,
  resolveSearchPlaceholder,
  serializePickerSelection,
  type SubmissionPickerItem,
} from './submissionPickerField'

export type PickerRecord = {
  submissionId: number
  formId: number
  label: string
  fields?: Array<{ label: string; value: string }>
}

type SubmissionPickerInputProps = {
  value: string
  settings: FieldSettings | null | undefined
  onChange: (value: string) => void
  textColor: string
  mutedColor: string
  borderColor: string
  inputBg: string
  records?: PickerRecord[]
  loading?: boolean
  onOpenRequest?: () => void
  editable?: boolean
  showInfoBanner?: boolean
  className?: string
  'aria-label'?: string
}

export function SubmissionPickerInput({
  value,
  settings,
  onChange,
  textColor,
  mutedColor,
  borderColor,
  inputBg,
  records = [],
  loading = false,
  onOpenRequest,
  editable = true,
  showInfoBanner = true,
  className = '',
  'aria-label': ariaLabel = 'Sélecteur de soumissions',
}: SubmissionPickerInputProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const selected = parsePickerSelection(value)
  const allowMultiple = resolvePickerAllowMultiple(settings)
  const addText = resolveAddButtonText(settings)
  const changeText = resolveChangeButtonText(settings)
  const searchPlaceholder = resolveSearchPlaceholder(settings)
  const buttonBg = resolvePickerButtonBg(settings)
  const linked = resolveLinkedFormIds(settings)
  const connected = linked.length > 0

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return records
    return records.filter((record) => {
      if (record.label.toLowerCase().includes(q)) return true
      return (record.fields ?? []).some(
        (field) =>
          field.label.toLowerCase().includes(q) ||
          field.value.toLowerCase().includes(q),
      )
    })
  }, [query, records])

  function toggleRecord(record: PickerRecord) {
    if (!editable) return
    const item: SubmissionPickerItem = {
      submissionId: record.submissionId,
      formId: record.formId,
      label: record.label,
    }
    if (!allowMultiple) {
      onChange(serializePickerSelection([item]))
      setOpen(false)
      setQuery('')
      return
    }
    const exists = selected.some((row) => row.submissionId === item.submissionId)
    const next = exists
      ? selected.filter((row) => row.submissionId !== item.submissionId)
      : [...selected, item]
    onChange(serializePickerSelection(next))
  }

  function removeItem(submissionId: number) {
    if (!editable) return
    onChange(
      serializePickerSelection(selected.filter((row) => row.submissionId !== submissionId)),
    )
  }

  function handleOpen() {
    if (!editable) return
    onOpenRequest?.()
    setOpen(true)
  }

  return (
    <div className={`w-full text-left ${className}`} aria-label={ariaLabel}>
      {selected.length > 0 ? (
        <div className="mb-3 space-y-2">
          {selected.map((item) => (
            <div
              key={item.submissionId}
              className="flex items-start justify-between gap-2 rounded-xl border px-3 py-2"
              style={{ borderColor, backgroundColor: inputBg, color: textColor }}
            >
              <p className="min-w-0 flex-1 text-sm whitespace-pre-wrap break-words">
                {item.label || `Soumission #${item.submissionId}`}
              </p>
              {editable ? (
                <button
                  type="button"
                  onClick={() => removeItem(item.submissionId)}
                  className="shrink-0 rounded-md p-1 opacity-70 hover:opacity-100"
                  aria-label="Retirer"
                >
                  <X size={14} strokeWidth={2} />
                </button>
              ) : null}
            </div>
          ))}
          {editable ? (
            <button
              type="button"
              onClick={handleOpen}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium"
              style={{
                borderColor,
                backgroundColor: buttonBg,
                color: textColor,
              }}
            >
              {allowMultiple ? (
                <>
                  <Plus size={14} strokeWidth={2.5} aria-hidden />
                  {addText}
                </>
              ) : (
                changeText
              )}
            </button>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          disabled={!editable}
          onClick={handleOpen}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium disabled:cursor-default"
          style={{
            borderColor,
            backgroundColor: buttonBg === '#ffffff' ? inputBg : buttonBg,
            color: textColor,
          }}
        >
          <Plus size={14} strokeWidth={2.5} aria-hidden />
          {addText}
        </button>
      )}

      {showInfoBanner ? (
        <div
          className="mt-3 flex gap-2 rounded-xl border px-3 py-2.5 text-left"
          style={{
            borderColor: 'rgba(59, 130, 246, 0.35)',
            backgroundColor: 'rgba(219, 234, 254, 0.95)',
            color: '#1e3a8a',
          }}
        >
          <Info size={16} strokeWidth={2.5} className="mt-0.5 shrink-0" aria-hidden />
          <div className="min-w-0 text-xs leading-relaxed">
            <p className="font-semibold">
              {connected
                ? 'Sélecteur de soumissions connecté'
                : 'Sélecteur de soumissions'}
            </p>
            <p className="mt-0.5 opacity-90">
              Les contributions via ce formulaire seront accessibles au public. Ajoutez une
              page de connexion pour limiter l&apos;accès aux contributions.
            </p>
          </div>
        </div>
      ) : null}

      {open && editable ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-4">
          <div
            className="flex max-h-[80vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
            style={{ borderColor, backgroundColor: inputBg, color: textColor }}
            role="dialog"
            aria-modal="true"
            aria-label="Choisir une soumission"
          >
            <div className="flex items-center gap-2 border-b px-3 py-2.5" style={{ borderColor }}>
              <Search size={16} strokeWidth={2} style={{ color: mutedColor }} aria-hidden />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={searchPlaceholder}
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:opacity-50"
                style={{ color: textColor }}
                autoFocus
              />
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  setQuery('')
                }}
                className="rounded-md p-1 opacity-70 hover:opacity-100"
                aria-label="Fermer"
              >
                <X size={16} strokeWidth={2} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              {loading ? (
                <p className="px-1 py-6 text-center text-sm" style={{ color: mutedColor }}>
                  Chargement des soumissions…
                </p>
              ) : filtered.length === 0 ? (
                <p className="px-1 py-6 text-center text-sm" style={{ color: mutedColor }}>
                  {connected
                    ? 'Aucune soumission trouvée dans le formulaire source. Publiez ce formulaire source et envoyez au moins une réponse, puis réessayez.'
                    : 'Connectez un formulaire source dans les paramètres.'}
                </p>
              ) : (
                <ul className="space-y-2">
                  {filtered.map((record) => {
                    const isSelected = selected.some(
                      (row) => row.submissionId === record.submissionId,
                    )
                    return (
                      <li key={`${record.formId}-${record.submissionId}`}>
                        <button
                          type="button"
                          onClick={() => toggleRecord(record)}
                          className="w-full rounded-xl border px-3 py-2.5 text-left transition hover:opacity-95"
                          style={{
                            borderColor: isSelected ? '#2563eb' : borderColor,
                            backgroundColor: isSelected
                              ? 'rgba(37, 99, 235, 0.12)'
                              : 'transparent',
                            color: textColor,
                          }}
                        >
                          <p className="text-sm font-medium whitespace-pre-wrap break-words">
                            {record.label || `Soumission #${record.submissionId}`}
                          </p>
                          {(record.fields ?? []).length > 0 ? (
                            <div className="mt-2 space-y-1">
                              {record.fields!.map((field) => (
                                <p
                                  key={`${record.submissionId}-${field.label}`}
                                  className="text-xs whitespace-pre-wrap break-words opacity-80"
                                  style={{ color: mutedColor }}
                                >
                                  <span className="font-medium">{field.label}</span>
                                  {field.value ? ` : ${field.value}` : ''}
                                </p>
                              ))}
                            </div>
                          ) : null}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            {allowMultiple ? (
              <div
                className="flex justify-end border-t px-3 py-2.5"
                style={{ borderColor }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    setQuery('')
                  }}
                  className="rounded-full bg-[#2563eb] px-4 py-1.5 text-sm font-semibold text-white"
                >
                  Terminé
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
