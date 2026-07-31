import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toUserFacingErrorMessage } from '../../api/client'
import {
  clearPublicSessionId,
  getOrCreatePublicSessionId,
  getPublicForm,
  submitPublicForm,
  upsertPublicFormSession,
  type PublicForm,
  type PublicFormField,
} from '../../api/publicFormApi'
import { getTheme } from '../dashboard/forms/formData'
import { resolveNextPageId } from '../../forms/logicEvaluate'
import type { LogicRule } from '../builder/logic/types'

type Step = 'cover' | 'fields' | 'thanks'

type Answers = Record<number, string>

function isDisplayField(field: PublicFormField): boolean {
  return (
    field.fieldType.startsWith('DISPLAY_') ||
    field.fieldType === 'PROGRESS_BAR' ||
    field.fieldType === 'SECTION_COLLAPSE'
  )
}

export function PublicFormPage() {
  const { formId: formIdParam } = useParams()
  const formId = Number(formIdParam)

  const [form, setForm] = useState<PublicForm | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState<Step>('cover')
  const [fieldIndex, setFieldIndex] = useState(0)
  const [pageId, setPageId] = useState<string | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)

  const answersRef = useRef(answers)
  const fieldIndexRef = useRef(fieldIndex)
  const saveTimerRef = useRef<number | null>(null)

  const theme = getTheme('dark')
  const fields = useMemo(
    () =>
      form
        ? [...form.fields].sort((a, b) => a.displayOrder - b.displayOrder)
        : [],
    [form],
  )
  const fieldsById = useMemo(() => new Map(fields.map((field) => [field.id, field])), [fields])
  const logicRules = useMemo<LogicRule[]>(
    () =>
      (form?.logicRules ?? []).map((rule) => ({
        id: rule.id,
        sourcePageId: rule.sourcePageId,
        targetPageId: rule.targetPageId,
        conditions: (rule.conditions ?? []).map((condition) => ({
          fieldId: condition.fieldId,
          operator: (condition.operator as LogicRule['conditions'][0]['operator']) || 'equals',
          value: condition.value ?? '',
        })),
      })),
    [form?.logicRules],
  )
  const pages = form?.pages ?? []
  const usePageLogic = pages.length > 0

  const answerableOnPage = useMemo(() => {
    if (!usePageLogic || !pageId) {
      return fields.filter((field) => !isDisplayField(field))
    }
    const page = pages.find((item) => item.id === pageId)
    if (!page) return []
    return (page.fieldIds ?? [])
      .map((id) => fieldsById.get(id))
      .filter((field): field is PublicFormField => field != null && !isDisplayField(field))
  }, [fields, fieldsById, pageId, pages, usePageLogic])

  const currentField = usePageLogic
    ? answerableOnPage[fieldIndex] ?? null
    : fields[fieldIndex] ?? null
  const isLastField = usePageLogic
    ? answerableOnPage.length === 0 || fieldIndex >= answerableOnPage.length - 1
    : fields.length === 0 || fieldIndex >= fields.length - 1

  useEffect(() => {
    answersRef.current = answers
  }, [answers])

  useEffect(() => {
    fieldIndexRef.current = fieldIndex
  }, [fieldIndex])

  useEffect(() => {
    if (!Number.isFinite(formId) || formId <= 0) {
      setLoading(false)
      setError('Lien de formulaire invalide.')
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    const sid = getOrCreatePublicSessionId(formId)
    setSessionId(sid)
    void getPublicForm(formId)
      .then((data) => {
        if (cancelled) return
        setForm(data)
        setStep('cover')
        const firstContent = (data.pages ?? []).find(
          (page) => page.type !== 'cover' && page.type !== 'ending',
        )
        setPageId(firstContent?.id ?? data.pages?.[0]?.id ?? null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(toUserFacingErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [formId])

  const persistSession = useCallback(
    async (options?: { status?: 'IN_PROGRESS' | 'COMPLETED'; lastFieldId?: number | null }) => {
      if (!form || !sessionId) return
      const snapshot = answersRef.current
      const index = fieldIndexRef.current
      const activeList = usePageLogic ? answerableOnPage : fields
      const lastFieldId =
        options?.lastFieldId !== undefined
          ? options.lastFieldId
          : activeList[index]?.id ?? null
      try {
        await upsertPublicFormSession(form.id, {
          sessionId,
          lastFieldId,
          status: options?.status ?? 'IN_PROGRESS',
          answers: fields.map((field) => ({
            fieldId: field.id,
            value: (snapshot[field.id] ?? '').trim() || null,
          })),
        })
      } catch {
        // Autosave best-effort: ne bloque pas le parcours répondant.
      }
    },
    [answerableOnPage, fields, form, sessionId, usePageLogic],
  )

  const schedulePersist = useCallback(
    (delayMs = 600) => {
      if (saveTimerRef.current != null) {
        window.clearTimeout(saveTimerRef.current)
      }
      saveTimerRef.current = window.setTimeout(() => {
        void persistSession()
      }, delayMs)
    },
    [persistSession],
  )

  useEffect(() => {
    return () => {
      if (saveTimerRef.current != null) {
        window.clearTimeout(saveTimerRef.current)
      }
    }
  }, [])

  function setAnswer(fieldId: number, value: string) {
    setAnswers((current) => ({ ...current, [fieldId]: value }))
    setFieldError(null)
    schedulePersist()
  }

  function toggleMulti(fieldId: number, option: string) {
    const current = answers[fieldId] ?? ''
    const selected = current
      ? current.split(',').map((item) => item.trim()).filter(Boolean)
      : []
    const next = selected.includes(option)
      ? selected.filter((item) => item !== option)
      : [...selected, option]
    setAnswer(fieldId, next.join(', '))
  }

  function validateField(field: PublicFormField): string | null {
    if (isDisplayField(field)) return null
    const raw = (answers[field.id] ?? '').trim()
    if (field.required && !raw) {
      return 'Ce champ est obligatoire.'
    }
    if (!raw) return null
    if (field.fieldType === 'EMAIL' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
      return 'Adresse e-mail invalide.'
    }
    if (
      (field.fieldType === 'NUMBER' || field.fieldType === 'CURRENCY') &&
      Number.isNaN(Number(raw.replace(',', '.')))
    ) {
      return 'Valeur numérique invalide.'
    }
    if (field.fieldType === 'RATING' || field.fieldType === 'OPINION_SCALE') {
      const n = Number(raw)
      if (!Number.isInteger(n) || n < 1 || n > 5) {
        return 'Choisissez une note entre 1 et 5.'
      }
    }
    return null
  }

  async function advanceWithPageLogic() {
    if (!pageId) {
      await handleSubmit()
      return
    }
    const answersByString: Record<string, string | null> = {}
    for (const [key, value] of Object.entries(answers)) {
      answersByString[String(key)] = value
    }
    const nextId = resolveNextPageId(pageId, pages, logicRules, answersByString)
    if (nextId == null) {
      await handleSubmit()
      return
    }
    const nextPage = pages.find((page) => page.id === nextId)
    if (nextPage?.type === 'ending') {
      await handleSubmit()
      return
    }
    setPageId(nextId)
    setFieldIndex(0)
    setFieldError(null)
  }

  async function goNext() {
    if (!currentField) {
      if (usePageLogic) {
        await advanceWithPageLogic()
        return
      }
      await handleSubmit()
      return
    }
    const validation = validateField(currentField)
    if (validation) {
      setFieldError(validation)
      return
    }
    await persistSession({ lastFieldId: currentField.id })
    if (isLastField) {
      if (usePageLogic) {
        await advanceWithPageLogic()
        return
      }
      await handleSubmit()
      return
    }
    setFieldIndex((index) => index + 1)
    setFieldError(null)
  }

  async function startForm() {
    if (fields.length === 0) {
      await handleSubmit()
      return
    }
    setStep('fields')
    setFieldIndex(0)
    if (usePageLogic) {
      const first =
        pages.find((page) => page.type === 'form') ??
        pages.find((page) => page.type !== 'cover')
      setPageId(first?.id ?? pages[0]?.id ?? null)
    }
    await persistSession({ lastFieldId: fields[0]?.id ?? null })
  }

  async function handleSubmit() {
    if (!form) return
    for (const field of fields) {
      const validation = validateField(field)
      if (validation) {
        const index = fields.findIndex((item) => item.id === field.id)
        setFieldIndex(Math.max(0, index))
        setStep('fields')
        setFieldError(validation)
        return
      }
    }

    setSubmitting(true)
    setFieldError(null)
    try {
      await submitPublicForm(form.id, {
        sessionId: sessionId ?? undefined,
        answers: fields.map((field) => ({
          fieldId: field.id,
          value: (answers[field.id] ?? '').trim() || null,
        })),
      })
      clearPublicSessionId(form.id)
      setStep('thanks')
    } catch (err) {
      setFieldError(toUserFacingErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center px-6"
        style={{ backgroundColor: theme.canvasBg, color: theme.mutedColor }}
      >
        <p className="text-sm font-medium">Chargement du formulaire…</p>
      </div>
    )
  }

  if (error || !form) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center"
        style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
      >
        <h1 className="text-2xl font-semibold">Formulaire indisponible</h1>
        <p className="max-w-md text-sm" style={{ color: theme.mutedColor }}>
          {error ?? 'Ce formulaire n’est pas publié ou n’existe pas.'}
        </p>
        <Link to="/" className="text-sm font-medium text-[#2563eb] hover:underline">
          Retour à l’accueil
        </Link>
      </div>
    )
  }

  if (step === 'thanks') {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center px-6 text-center"
        style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
      >
        <div
          className="mb-5 flex h-14 w-14 items-center justify-center rounded-full text-2xl text-white"
          style={{ backgroundColor: theme.buttonBg }}
        >
          ✓
        </div>
        <h1 className="text-3xl font-semibold">Merci d&apos;avoir répondu !</h1>
        <p className="mt-3 max-w-md text-sm" style={{ color: theme.mutedColor }}>
          Votre réponse a bien été enregistrée.
        </p>
      </div>
    )
  }

  if (step === 'cover') {
    const coverPage = pages.find((page) => page.type === 'cover')
    const description =
      (coverPage?.description ?? form.description)
      && (coverPage?.description ?? form.description)!.trim() !== 'Description (optionnel)'
      && (coverPage?.description ?? form.description)!.trim() !== 'Description (optional)'
        ? (coverPage?.description ?? form.description)!.trim()
        : null
    const buttonLabel = coverPage?.buttonText?.trim() || 'Start'
    const layout = coverPage?.customCoverLayout ?? 'centered'
    const title = coverPage?.title?.trim() || form.title
    const imageAbove = coverPage?.imageAboveTitle
    const media = coverPage?.coverMediaUrl

    const content = (
      <div className={`flex w-full max-w-md flex-col ${layout.startsWith('split') ? 'items-start text-left' : 'items-center text-center'}`}>
        {imageAbove ? (
          <img src={imageAbove} alt="" className="mb-5 max-h-28 w-auto max-w-full rounded-xl object-contain" />
        ) : null}
        <h1 className="max-w-xl text-4xl font-semibold tracking-tight">{title}</h1>
        {description && (
          <p className="mt-4 max-w-lg text-base" style={{ color: theme.mutedColor }}>
            {description}
          </p>
        )}
        <button
          type="button"
          onClick={() => void startForm()}
          className="mt-8 rounded-xl px-6 py-3 text-sm font-semibold transition hover:opacity-90"
          style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
        >
          {buttonLabel}
        </button>
        <p className="mt-8 text-xs" style={{ color: theme.mutedColor }}>
          Propulsé par AgenticForms
        </p>
      </div>
    )

    if (layout === 'split-left' || layout === 'split-right') {
      const mediaPanel = media ? (
        <div className="hidden min-h-screen w-1/2 bg-cover bg-center md:block" style={{ backgroundImage: `url(${media})` }} />
      ) : (
        <div className="hidden min-h-screen w-1/2 bg-gradient-to-br from-slate-700 to-slate-900 md:block" />
      )
      return (
        <div
          className="flex min-h-screen"
          style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
        >
          {layout === 'split-left' ? mediaPanel : null}
          <div className="flex flex-1 items-center justify-center px-6 py-10">{content}</div>
          {layout === 'split-right' ? mediaPanel : null}
        </div>
      )
    }

    if (layout === 'card') {
      return (
        <div
          className="flex min-h-screen items-center justify-center px-6 py-10"
          style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border shadow-xl"
            style={{ borderColor: theme.inputBorder, backgroundColor: theme.inputBg }}
          >
            {media ? (
              <div className="h-44 w-full bg-cover bg-center" style={{ backgroundImage: `url(${media})` }} />
            ) : (
              <div className="h-44 w-full bg-gradient-to-br from-slate-700 to-slate-900" />
            )}
            <div className="px-6 py-8">{content}</div>
          </div>
        </div>
      )
    }

    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center px-6 text-center"
        style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
      >
        {content}
      </div>
    )
  }

  if (fields.length === 0) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center"
        style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
      >
        <h1 className="text-2xl font-semibold">{form.title}</h1>
        <p className="text-sm" style={{ color: theme.mutedColor }}>
          Ce formulaire ne contient aucun champ pour le moment.
        </p>
        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleSubmit()}
          className="rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-60"
          style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
        >
          {submitting ? 'Envoi…' : 'Envoyer'}
        </button>
      </div>
    )
  }

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: theme.canvasBg, color: theme.textColor }}
    >
      <div className="h-1 w-full bg-white/10">
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${((fieldIndex + 1) / fields.length) * 100}%`,
            backgroundColor: theme.buttonBg,
          }}
        />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide" style={{ color: theme.mutedColor }}>
            Question {fieldIndex + 1} / {fields.length}
            {currentField?.required ? ' · Obligatoire' : ''}
          </p>
          <h2 className="text-3xl font-semibold leading-tight">{currentField?.label}</h2>

          <div className="mt-8">
            {currentField && (
              <FieldInput
                field={currentField}
                value={answers[currentField.id] ?? ''}
                theme={theme}
                onChange={(value) => setAnswer(currentField.id, value)}
                onToggleMulti={(option) => toggleMulti(currentField.id, option)}
              />
            )}
          </div>

          {fieldError && (
            <p className="mt-4 text-sm text-rose-400">{fieldError}</p>
          )}

          <div className="mt-8 flex items-center gap-3">
            {fieldIndex > 0 && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setFieldIndex((index) => Math.max(0, index - 1))
                  setFieldError(null)
                }}
                className="rounded-xl border px-4 py-3 text-sm font-medium disabled:opacity-60"
                style={{ borderColor: theme.inputBorder, color: theme.textColor }}
              >
                Retour
              </button>
            )}
            <button
              type="button"
              disabled={submitting}
              onClick={() => void goNext()}
              className="rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-60"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
            >
              {submitting ? 'Envoi…' : isLastField ? 'Envoyer' : 'OK'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function FieldInput({
  field,
  value,
  theme,
  onChange,
  onToggleMulti,
}: {
  field: PublicFormField
  value: string
  theme: ReturnType<typeof getTheme>
  onChange: (value: string) => void
  onToggleMulti: (option: string) => void
}) {
  const selected = value
    ? value.split(',').map((item) => item.trim()).filter(Boolean)
    : []

  const inputClass =
    'w-full rounded-xl border px-4 py-3 text-base outline-none focus:ring-2 focus:ring-[#2563eb]/40'
  const inputStyle = {
    backgroundColor: theme.inputBg,
    borderColor: theme.inputBorder,
    color: theme.textColor,
  }

  switch (field.fieldType) {
    case 'TEXTAREA':
      return (
        <textarea
          rows={4}
          value={value}
          placeholder={field.placeholder ?? undefined}
          onChange={(event) => onChange(event.target.value)}
          className={`${inputClass} resize-none`}
          style={inputStyle}
        />
      )
    case 'SINGLE_CHOICE':
      return (
        <div className="space-y-2">
          {(field.options ?? []).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onChange(option)}
              className="flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition"
              style={{
                ...inputStyle,
                borderColor: value === option ? theme.buttonBg : theme.inputBorder,
              }}
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-full border text-[10px]"
                style={{
                  borderColor: value === option ? theme.buttonBg : theme.inputBorder,
                  backgroundColor: value === option ? theme.buttonBg : 'transparent',
                  color: value === option ? theme.buttonText : theme.mutedColor,
                }}
              >
                {value === option ? '●' : ''}
              </span>
              {option}
            </button>
          ))}
        </div>
      )
    case 'MULTIPLE_CHOICE':
    case 'CHECKBOX':
      return (
        <div className="space-y-2">
          {(field.options ?? []).map((option) => {
            const checked = selected.includes(option)
            return (
              <button
                key={option}
                type="button"
                onClick={() => onToggleMulti(option)}
                className="flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition"
                style={{
                  ...inputStyle,
                  borderColor: checked ? theme.buttonBg : theme.inputBorder,
                }}
              >
                <span
                  className="flex h-5 w-5 items-center justify-center rounded border text-[10px]"
                  style={{
                    borderColor: checked ? theme.buttonBg : theme.inputBorder,
                    backgroundColor: checked ? theme.buttonBg : 'transparent',
                    color: checked ? theme.buttonText : theme.mutedColor,
                  }}
                >
                  {checked ? '✓' : ''}
                </span>
                {option}
              </button>
            )
          })}
        </div>
      )
    case 'RATING':
      return (
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((score) => (
            <button
              key={score}
              type="button"
              onClick={() => onChange(String(score))}
              className="flex h-12 w-12 items-center justify-center rounded-xl border text-sm font-semibold transition"
              style={{
                borderColor: value === String(score) ? theme.buttonBg : theme.inputBorder,
                backgroundColor: value === String(score) ? theme.buttonBg : theme.inputBg,
                color: value === String(score) ? theme.buttonText : theme.textColor,
              }}
            >
              {score}
            </button>
          ))}
        </div>
      )
    case 'DATE':
      return (
        <input
          type="date"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
          style={inputStyle}
        />
      )
    case 'NUMBER':
      return (
        <input
          type="number"
          value={value}
          placeholder={field.placeholder ?? undefined}
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
          style={inputStyle}
        />
      )
    case 'EMAIL':
      return (
        <input
          type="email"
          value={value}
          placeholder={field.placeholder ?? 'email@exemple.fr'}
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
          style={inputStyle}
        />
      )
    case 'TEXT':
    default:
      return (
        <input
          type="text"
          value={value}
          placeholder={field.placeholder ?? undefined}
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
          style={inputStyle}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              ;(event.currentTarget.form as HTMLFormElement | null)?.requestSubmit?.()
            }
          }}
        />
      )
  }
}
