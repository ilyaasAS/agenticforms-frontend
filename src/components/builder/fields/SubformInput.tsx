import { useMemo, useState } from 'react'
import { ArrowRight, ExternalLink, Info, Plus, X } from 'lucide-react'
import type { FieldSettings } from '../../../forms/types'
import type { PublicForm, PublicFormField } from '../../../api/publicFormApi'
import { getPublicForm, submitPublicForm } from '../../../api/publicFormApi'
import {
  createSubformEntryId,
  EMPTY_ENTRY_LABEL,
  labelFromAnswers,
  parseSubformEntries,
  resolveSubformButtonText,
  resolveSubformFormId,
  resolveSubformMaxCount,
  resolveSubformMaxEnabled,
  resolveSubformPrimaryFieldId,
  serializeSubformEntries,
  type SubformEntry,
} from './subformField'

type SubformInputProps = {
  value: string
  settings: FieldSettings | null | undefined
  onChange: (value: string) => void
  textColor: string
  mutedColor: string
  borderColor: string
  inputBg: string
  buttonBg?: string
  buttonText?: string
  editable?: boolean
  showInfoBanner?: boolean
  className?: string
  'aria-label'?: string
}

function isAnswerableField(field: PublicFormField): boolean {
  return !String(field.fieldType).startsWith('DISPLAY_') && field.fieldType !== 'SECTION_COLLAPSE'
}

function SimpleLinkedField({
  field,
  value,
  onChange,
  textColor,
  borderColor,
  inputBg,
}: {
  field: PublicFormField
  value: string
  onChange: (value: string) => void
  textColor: string
  borderColor: string
  inputBg: string
}) {
  const inputClass =
    'w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2563eb]/40'
  const style = {
    backgroundColor: inputBg,
    borderColor,
    color: textColor,
  }

  if (field.fieldType === 'TEXTAREA' || field.fieldType === 'RICH_TEXT') {
    return (
      <textarea
        rows={3}
        value={value}
        placeholder={field.placeholder ?? undefined}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputClass} resize-y`}
        style={style}
      />
    )
  }

  if (field.fieldType === 'SINGLE_CHOICE' || field.fieldType === 'DROPDOWN') {
    return (
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
        style={style}
      >
        <option value="">Sélectionner…</option>
        {(field.options ?? []).map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    )
  }

  if (
    field.fieldType === 'MULTIPLE_CHOICE' ||
    field.fieldType === 'MULTISELECT' ||
    field.fieldType === 'CHECKBOX'
  ) {
    const selected = new Set(
      value
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean),
    )
    return (
      <div className="space-y-2">
        {(field.options ?? []).map((option) => {
          const checked = selected.has(option)
          return (
            <label
              key={option}
              className="flex items-center gap-2 text-sm"
              style={{ color: textColor }}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => {
                  const next = new Set(selected)
                  if (checked) next.delete(option)
                  else next.add(option)
                  onChange([...next].join(', '))
                }}
              />
              {option}
            </label>
          )
        })}
      </div>
    )
  }

  if (field.fieldType === 'RATING' || field.fieldType === 'OPINION_SCALE' || field.fieldType === 'NUMBER' || field.fieldType === 'SLIDER') {
    return (
      <input
        type="number"
        value={value}
        placeholder={field.placeholder ?? undefined}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
        style={style}
      />
    )
  }

  if (field.fieldType === 'DATE') {
    return (
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
        style={style}
      />
    )
  }

  if (field.fieldType === 'TIME') {
    return (
      <input
        type="time"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
        style={style}
      />
    )
  }

  if (field.fieldType === 'COLOR') {
    return (
      <input
        type="color"
        value={value || '#2563eb'}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-xl border p-1"
        style={{ borderColor, backgroundColor: inputBg }}
      />
    )
  }

  const type =
    field.fieldType === 'EMAIL'
      ? 'email'
      : field.fieldType === 'URL'
        ? 'url'
        : field.fieldType === 'PASSWORD'
          ? 'password'
          : field.fieldType === 'PHONE'
            ? 'tel'
            : 'text'

  return (
    <input
      type={type}
      value={value}
      placeholder={field.placeholder ?? field.label}
      onChange={(event) => onChange(event.target.value)}
      className={inputClass}
      style={style}
      aria-label={field.label}
    />
  )
}

export function SubformInput({
  value,
  settings,
  onChange,
  textColor,
  mutedColor,
  borderColor,
  inputBg,
  buttonBg,
  buttonText = '#0f172a',
  editable = true,
  showInfoBanner = true,
  className = '',
  'aria-label': ariaLabel = 'Sous-formulaire',
}: SubformInputProps) {
  const entries = parseSubformEntries(value)
  const linkedFormId = resolveSubformFormId(settings)
  const primaryFieldId = resolveSubformPrimaryFieldId(settings)
  const createLabel = resolveSubformButtonText(settings)
  const maxEnabled = resolveSubformMaxEnabled(settings)
  const maxCount = resolveSubformMaxCount(settings)
  const connected = linkedFormId != null

  const [activeEntryId, setActiveEntryId] = useState<string | null>(null)
  const [linkedForm, setLinkedForm] = useState<PublicForm | null>(null)
  const [loadingForm, setLoadingForm] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [fieldIndex, setFieldIndex] = useState(0)

  const activeEntry = useMemo(
    () => entries.find((entry) => entry.id === activeEntryId) ?? null,
    [entries, activeEntryId],
  )

  const answerableFields = useMemo(
    () => (linkedForm?.fields ?? []).filter(isAnswerableField),
    [linkedForm],
  )

  const atMax =
    maxEnabled && entries.filter((e) => e.status === 'completed').length >= maxCount

  async function ensureLinkedForm() {
    if (!linkedFormId) {
      setFormError('Connectez un sous-formulaire dans les paramètres.')
      return null
    }
    if (linkedForm?.id === linkedFormId) return linkedForm
    setLoadingForm(true)
    setFormError(null)
    try {
      const form = await getPublicForm(linkedFormId)
      setLinkedForm(form)
      return form
    } catch {
      setFormError(
        'Impossible de charger le sous-formulaire. Publiez le formulaire lié puis réessayez.',
      )
      setLinkedForm(null)
      return null
    } finally {
      setLoadingForm(false)
    }
  }

  async function openEntry(entryId: string) {
    if (!editable) return
    const form = await ensureLinkedForm()
    if (!form) return
    setFieldIndex(0)
    setActiveEntryId(entryId)
  }

  async function handleCreate() {
    if (!editable || atMax) return
    const form = await ensureLinkedForm()
    if (!form) return
    const entry: SubformEntry = {
      id: createSubformEntryId(),
      status: 'in_progress',
      label: EMPTY_ENTRY_LABEL,
      answers: {},
      submissionId: null,
    }
    onChange(serializeSubformEntries([...entries, entry]))
    setFieldIndex(0)
    setActiveEntryId(entry.id)
  }

  function updateActiveAnswers(fieldId: number, nextValue: string) {
    if (!activeEntry) return
    const answers = { ...activeEntry.answers, [String(fieldId)]: nextValue }
    const nextEntries = entries.map((entry) =>
      entry.id === activeEntry.id
        ? {
            ...entry,
            answers,
            label: labelFromAnswers(answers, primaryFieldId),
          }
        : entry,
    )
    onChange(serializeSubformEntries(nextEntries))
  }

  function removeEntry(entryId: string) {
    if (!editable) return
    onChange(serializeSubformEntries(entries.filter((entry) => entry.id !== entryId)))
    if (activeEntryId === entryId) setActiveEntryId(null)
  }

  async function finishActiveEntry(markCompleted: boolean) {
    if (!activeEntry || !linkedFormId) return
    setSaving(true)
    setFormError(null)
    try {
      let submissionId = activeEntry.submissionId ?? null
      if (markCompleted) {
        const payload = Object.entries(activeEntry.answers).map(([fieldId, answer]) => ({
          fieldId: Number(fieldId),
          value: answer,
        }))
        const result = await submitPublicForm(linkedFormId, { answers: payload })
        submissionId = result.id
      }
      const label = labelFromAnswers(activeEntry.answers, primaryFieldId)
      const nextEntries = entries.map((entry) =>
        entry.id === activeEntry.id
          ? {
              ...entry,
              status: markCompleted ? ('completed' as const) : ('in_progress' as const),
              label: markCompleted ? label : entry.label || EMPTY_ENTRY_LABEL,
              submissionId,
            }
          : entry,
      )
      onChange(serializeSubformEntries(nextEntries))
      setActiveEntryId(null)
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Impossible d’enregistrer la soumission du sous-formulaire.',
      )
    } finally {
      setSaving(false)
    }
  }

  const currentField = answerableFields[fieldIndex] ?? null
  const isLastField = fieldIndex >= answerableFields.length - 1

  return (
    <div className={`w-full text-left ${className}`} aria-label={ariaLabel}>
      <div className="space-y-2">
        {entries.map((entry) => {
          const completed = entry.status === 'completed'
          return (
            <div
              key={entry.id}
              className="flex items-center gap-2 rounded-xl border px-3 py-2"
              style={{ borderColor, backgroundColor: inputBg, color: textColor }}
            >
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  completed
                    ? 'bg-sky-500 text-white'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {completed ? 'Complété' : 'En cours'}
              </span>
              <p className="min-w-0 flex-1 truncate text-sm">
                {entry.label || EMPTY_ENTRY_LABEL}
              </p>
              {editable ? (
                <>
                  <button
                    type="button"
                    onClick={() => void openEntry(entry.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold"
                    style={{ borderColor: '#2563eb', color: '#2563eb' }}
                  >
                    {completed ? (
                      <>
                        Modifier
                        <ExternalLink size={12} strokeWidth={2} aria-hidden />
                      </>
                    ) : (
                      <>
                        Continuer
                        <ArrowRight size={12} strokeWidth={2} aria-hidden />
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeEntry(entry.id)}
                    className="shrink-0 rounded-md p-1 opacity-70 hover:opacity-100"
                    aria-label="Supprimer l’entrée"
                  >
                    <X size={14} strokeWidth={2} />
                  </button>
                </>
              ) : null}
            </div>
          )
        })}
      </div>

      {!atMax ? (
        <button
          type="button"
          disabled={!editable}
          onClick={() => void handleCreate()}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium disabled:cursor-default"
          style={{
            borderColor,
            backgroundColor: buttonBg ?? inputBg,
            color: buttonBg ? buttonText : textColor,
          }}
        >
          <Plus size={14} strokeWidth={2.5} aria-hidden />
          {createLabel}
        </button>
      ) : null}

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
              {connected ? 'Sous-formulaire connecté' : 'Sous-formulaire'}
            </p>
            <p className="mt-0.5 opacity-90">
              Les contributions via ce formulaire seront accessibles au public. Ajoutez une
              page de connexion pour limiter l&apos;accès aux contributions.
            </p>
          </div>
        </div>
      ) : null}

      {activeEntry && editable ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4">
          <div
            className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border shadow-2xl"
            style={{ borderColor, backgroundColor: inputBg, color: textColor }}
            role="dialog"
            aria-modal="true"
            aria-label="Sous-formulaire"
          >
            <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor }}>
              <p className="text-sm font-semibold">
                {linkedForm?.title || 'Sous-formulaire'}
              </p>
              <button
                type="button"
                onClick={() => void finishActiveEntry(false)}
                className="rounded-md p-1 opacity-70 hover:opacity-100"
                aria-label="Fermer"
              >
                <X size={16} strokeWidth={2} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
              {loadingForm ? (
                <p className="py-8 text-center text-sm" style={{ color: mutedColor }}>
                  Chargement…
                </p>
              ) : formError ? (
                <p className="py-6 text-center text-sm text-rose-500">{formError}</p>
              ) : currentField ? (
                <div>
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide" style={{ color: mutedColor }}>
                    Question {fieldIndex + 1} / {answerableFields.length}
                    {currentField.required ? ' · Obligatoire' : ''}
                  </p>
                  <h3 className="text-lg font-semibold">{currentField.label}</h3>
                  {currentField.settings?.caption ? (
                    <p className="mt-1 text-sm" style={{ color: mutedColor }}>
                      {currentField.settings.caption}
                    </p>
                  ) : null}
                  <div className="mt-4">
                    <SimpleLinkedField
                      field={currentField}
                      value={activeEntry.answers[String(currentField.id)] ?? ''}
                      onChange={(next) => updateActiveAnswers(currentField.id, next)}
                      textColor={textColor}
                      borderColor={borderColor}
                      inputBg={inputBg}
                    />
                  </div>
                </div>
              ) : (
                <p className="py-8 text-center text-sm" style={{ color: mutedColor }}>
                  Ce sous-formulaire n’a pas de champs à remplir.
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t px-4 py-3" style={{ borderColor }}>
              <button
                type="button"
                disabled={fieldIndex <= 0 || saving}
                onClick={() => setFieldIndex((index) => Math.max(0, index - 1))}
                className="rounded-xl border px-3 py-2 text-sm font-medium disabled:opacity-40"
                style={{ borderColor, color: textColor }}
              >
                Retour
              </button>
              {isLastField || answerableFields.length === 0 ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void finishActiveEntry(true)}
                  className="rounded-xl bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {saving ? 'Enregistrement…' : 'Terminer'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    setFieldIndex((index) =>
                      Math.min(answerableFields.length - 1, index + 1),
                    )
                  }
                  className="rounded-xl bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white"
                >
                  Suivant
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
