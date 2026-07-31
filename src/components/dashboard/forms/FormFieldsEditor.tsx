import { useRef, useState } from 'react'
import { toUserFacingErrorMessage } from '../../../api/client'
import type { FieldType } from '../../../forms/types'
import { questionTypeToFieldType } from '../../../forms/formMapper'
import type { FormQuestion } from './formData'
import { useFormEditor } from './FormEditorContext'
import { fieldTypeDisplayName, QUICK_CHANGE_TYPES } from '../../builder/fields/fieldTypeLabels'

type FormFieldsEditorProps = {
  readOnly?: boolean
  emptyHint?: string
  textColor?: string
  mutedColor?: string
  inputBg?: string
  inputBorder?: string
  selectedFieldId?: number | null
  onSelectField?: (fieldId: number | null) => void
  onOpenSettings?: (fieldId: number) => void
  settingsOpen?: boolean
}

export function FormFieldsEditor({
  readOnly = false,
  emptyHint,
  textColor = '#0f172a',
  mutedColor = '#64748b',
  inputBg = '#ffffff',
  inputBorder = '#e2e8f0',
  selectedFieldId: controlledSelectedId,
  onSelectField,
  onOpenSettings,
  settingsOpen,
}: FormFieldsEditorProps) {
  const { questions, addField, updateField, deleteField, moveField, isSaving } = useFormEditor()
  const [internalSelectedId, setInternalSelectedId] = useState<number | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [typePopoverId, setTypePopoverId] = useState<number | null>(null)
  const [dragId, setDragId] = useState<number | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)

  const selectedId =
    controlledSelectedId !== undefined ? controlledSelectedId : internalSelectedId

  function selectField(id: number | null) {
    if (controlledSelectedId === undefined) setInternalSelectedId(id)
    onSelectField?.(id)
  }

  async function handleAdd(fieldType: FieldType = 'TEXT') {
    setAdding(true)
    setLocalError(null)
    try {
      const created = await addField({
        label: `Nouvelle question ${questions.length + 1}`,
        fieldType,
        required: false,
        placeholder: fieldType === 'EMAIL' ? 'email@exemple.fr' : null,
      })
      selectField(created.id_question)
      onOpenSettings?.(created.id_question)
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    } finally {
      setAdding(false)
    }
  }

  async function handleDuplicate(question: FormQuestion) {
    setLocalError(null)
    try {
      const fieldType = question.fieldType ?? questionTypeToFieldType(question.type_question)
      const created = await addField({
        label: `${question.texte_question} (copie)`,
        fieldType,
        required: Boolean(question.required),
        options: question.options,
        placeholder: question.placeholder ?? null,
        uiComponent: question.uiComponent ?? null,
        settings: question.settings ?? null,
      })
      selectField(created.id_question)
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    }
  }

  async function handleChangeType(fieldId: number, fieldType: FieldType) {
    setLocalError(null)
    setTypePopoverId(null)
    try {
      await updateField(fieldId, { fieldType })
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    }
  }

  async function handleDelete(fieldId: number) {
    if (!window.confirm('Supprimer ce champ ?')) return
    setLocalError(null)
    try {
      await deleteField(fieldId)
      if (selectedId === fieldId) selectField(null)
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    }
  }

  async function handleDropReorder(targetId: number) {
    if (dragId == null || dragId === targetId) return
    const from = questions.findIndex((q) => q.id_question === dragId)
    const to = questions.findIndex((q) => q.id_question === targetId)
    if (from < 0 || to < 0) return
    const steps = to - from
    const direction = steps > 0 ? 'down' : 'up'
    for (let i = 0; i < Math.abs(steps); i += 1) {
      await moveField(dragId, direction)
    }
    setDragId(null)
  }

  return (
    <div className="w-full max-w-xl pr-14 text-left">
      {localError && (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {localError}
        </div>
      )}

      {questions.length === 0 ? (
        <div
          className="rounded-xl border border-dashed px-6 py-10 text-center text-sm"
          style={{ borderColor: inputBorder, color: mutedColor }}
        >
          {emptyHint ?? 'Aucun champ pour l’instant.'}
          {!readOnly && (
            <button
              type="button"
              disabled={adding || isSaving}
              onClick={() => void handleAdd('TEXT')}
              className="mt-4 inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {adding ? 'Ajout…' : '+ Ajouter un champ'}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((question) => {
            const isSelected = selectedId === question.id_question
            const half = Boolean(question.settings?.halfWidth)
            const fieldType = question.fieldType ?? questionTypeToFieldType(question.type_question)
            return (
              <div
                key={question.id_question}
                className={`relative ${half ? 'max-w-[50%]' : ''}`}
                draggable={!readOnly}
                onDragStart={() => setDragId(question.id_question)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => void handleDropReorder(question.id_question)}
                onDragEnd={() => setDragId(null)}
              >
                <div
                  role={readOnly ? undefined : 'button'}
                  tabIndex={readOnly ? undefined : 0}
                  onClick={() => {
                    if (readOnly) return
                    selectField(question.id_question)
                  }}
                  onKeyDown={(event) => {
                    if (readOnly) return
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      selectField(question.id_question)
                    }
                  }}
                  className={`rounded-xl border px-3 py-3 text-left transition ${
                    isSelected ? 'border-[#2563eb] shadow-md ring-2 ring-[#2563eb]/20' : ''
                  } ${readOnly ? '' : 'cursor-pointer hover:border-slate-300'} ${
                    dragId === question.id_question ? 'opacity-50' : ''
                  }`}
                  style={{ borderColor: isSelected ? '#2563eb' : inputBorder, backgroundColor: inputBg }}
                >
                  <div className="flex items-start gap-2">
                    {!readOnly && (
                      <span
                        className="mt-1 cursor-grab select-none px-0.5 text-xs leading-none tracking-tighter text-slate-300 active:cursor-grabbing"
                        title="Glisser pour réordonner"
                        aria-hidden
                      >
                        ⠿
                      </span>
                    )}
                    <div className="min-w-0 flex-1 pr-10">
                      <p className="text-sm font-semibold" style={{ color: textColor }}>
                        {question.texte_question}
                        {question.required ? <span className="text-rose-500"> *</span> : null}
                      </p>
                      {question.settings?.caption ? (
                        <p className="mt-0.5 text-xs" style={{ color: mutedColor }}>
                          {question.settings.caption}
                        </p>
                      ) : null}
                      <p className="mt-1 text-xs" style={{ color: mutedColor }}>
                        {fieldTypeDisplayName(fieldType)}
                        {question.placeholder ? ` · ${question.placeholder}` : ''}
                      </p>
                      {question.options?.length ? (
                        <ul className="mt-2 space-y-1 text-sm" style={{ color: mutedColor }}>
                          {question.options.map((option) => (
                            <li key={option}>○ {option}</li>
                          ))}
                        </ul>
                      ) : (
                        <div
                          className="mt-3 h-9 rounded-lg border border-dashed px-3 text-xs leading-9"
                          style={{ borderColor: inputBorder, color: mutedColor }}
                        >
                          {question.placeholder || question.settings?.defaultValue || 'Réponse…'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {isSelected && !readOnly && (
                  <div
                    className="absolute -right-12 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <ActionBtn
                      title="Settings"
                      active={settingsOpen}
                      onClick={() => onOpenSettings?.(question.id_question)}
                    >
                      ⚙
                    </ActionBtn>
                    <div className="relative" ref={popoverRef}>
                      <ActionBtn
                        title="Change type"
                        onClick={() =>
                          setTypePopoverId((current) =>
                            current === question.id_question ? null : question.id_question,
                          )
                        }
                      >
                        ⇄
                      </ActionBtn>
                      {typePopoverId === question.id_question ? (
                        <div className="absolute left-full top-0 ml-2 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                          {QUICK_CHANGE_TYPES.map((item) => (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() =>
                                void handleChangeType(question.id_question, item.value)
                              }
                              className="block w-full px-3 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-50"
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <ActionBtn
                      title="Duplicate"
                      onClick={() => void handleDuplicate(question)}
                    >
                      ▤
                    </ActionBtn>
                    <ActionBtn
                      title="Delete"
                      danger
                      onClick={() => void handleDelete(question.id_question)}
                    >
                      🗑
                    </ActionBtn>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {!readOnly && questions.length > 0 && (
        <button
          type="button"
          disabled={adding || isSaving}
          onClick={() => void handleAdd('TEXT')}
          className="mt-4 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-white/50 disabled:opacity-60"
        >
          + Ajouter un champ
        </button>
      )}
    </div>
  )
}

function ActionBtn({
  title,
  onClick,
  children,
  danger,
  active,
}: {
  title: string
  onClick: () => void
  children: React.ReactNode
  danger?: boolean
  active?: boolean
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm transition ${
        danger
          ? 'text-rose-600 hover:bg-rose-50'
          : active
            ? 'bg-slate-900 text-white'
            : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      {children}
    </button>
  )
}
