import { useEffect, useRef, useState } from 'react'
import { CircleHelp } from 'lucide-react'
import { useFormEditor } from '../../dashboard/forms/FormEditorContext'
import { LogicReferencePicker } from './LogicReferencePicker'
import { TemplateReferenceButton } from './TemplateReferenceButton'
import { TokenPillsInput, type TokenPillsInputHandle } from './TokenPillsInput'

type SettingsReferenceFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: string
  placeholder?: string
  live?: boolean
  /** Affiche le bouton bleu + et le raccourci @ (défaut : true). */
  withReference?: boolean
  excludeFieldId?: number | null
  type?: string
}

/**
 * Champ paramètres avec bouton bleu « + », raccourci `@`, et pastilles Fillout.
 */
export function SettingsReferenceField({
  label,
  value,
  onChange,
  hint,
  placeholder,
  live = false,
  withReference = true,
  excludeFieldId = null,
  type = 'text',
}: SettingsReferenceFieldProps) {
  const { questions, form } = useFormEditor()
  const [local, setLocal] = useState(value)
  const timerRef = useRef<number | null>(null)
  const pillsRef = useRef<TokenPillsInputHandle | null>(null)
  const mentionAnchorRef = useRef<HTMLDivElement | null>(null)
  const atIndexRef = useRef<number | null>(null)
  const [refOpen, setRefOpen] = useState(false)
  const [mentionAnchorPos, setMentionAnchorPos] = useState({ top: 0, left: 0 })

  const referenceQuestions =
    excludeFieldId != null
      ? questions.filter((q) => q.id_question !== excludeFieldId)
      : questions
  const current = live ? value : local

  useEffect(() => setLocal(value), [value])
  useEffect(() => {
    return () => {
      if (timerRef.current != null) window.clearTimeout(timerRef.current)
    }
  }, [])

  function scheduleCommit(next: string) {
    if (timerRef.current != null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      if (next !== value) onChange(next)
    }, 250)
  }

  function commitValue(next: string) {
    setLocal(next)
    if (live) {
      onChange(next)
      return
    }
    scheduleCommit(next)
  }

  function insertReference(token: string, replaceAt = false) {
    pillsRef.current?.insertToken(token, replaceAt)
    atIndexRef.current = null
    setRefOpen(false)
  }

  function openMentionFromCaret(el: HTMLInputElement | null) {
    if (!withReference || !el) return
    const caret = el.selectionStart ?? el.value.length
    if (caret < 1 || el.value[caret - 1] !== '@') return
    atIndexRef.current = caret - 1
    const rect = el.getBoundingClientRect()
    setMentionAnchorPos({
      top: rect.bottom + window.scrollY,
      left: rect.left + Math.min(140, Math.max(24, rect.width * 0.35)) + window.scrollX,
    })
    setRefOpen(true)
  }

  return (
    <label className="block">
      {label ? (
        <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-800">
          {label}
          {hint ? (
            <span className="inline-flex text-slate-400" title={hint}>
              <CircleHelp size={14} strokeWidth={2} aria-hidden />
            </span>
          ) : null}
        </span>
      ) : null}
      <div className="relative">
        {withReference ? (
          <TokenPillsInput
            value={current}
            onChange={commitValue}
            placeholder={placeholder}
            labels={{ questions: referenceQuestions, calculations: form.calculations }}
            handleRef={pillsRef}
            onBlur={() => {
              if (live) return
              if (timerRef.current != null) {
                window.clearTimeout(timerRef.current)
                timerRef.current = null
              }
              if (local !== value) onChange(local)
            }}
            onKeyDown={(event) => {
              if (event.key === '@') {
                window.setTimeout(
                  () => openMentionFromCaret(event.target as HTMLInputElement),
                  0,
                )
              }
              if (refOpen && event.key === 'Escape') setRefOpen(false)
            }}
          />
        ) : (
          <input
            type={type}
            value={current}
            placeholder={placeholder}
            onChange={(event) => commitValue(event.target.value)}
            onBlur={() => {
              if (live) return
              if (timerRef.current != null) {
                window.clearTimeout(timerRef.current)
                timerRef.current = null
              }
              if (local !== value) onChange(local)
            }}
            className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm outline-none focus:border-[#2563eb]"
          />
        )}
        {withReference ? (
          <div className="absolute top-1/2 right-1.5 z-10 -translate-y-1/2">
            <TemplateReferenceButton
              onInsert={(token) => insertReference(token)}
              questions={referenceQuestions}
              pages={form.pages}
              calculations={form.calculations}
            />
          </div>
        ) : null}
        {withReference ? (
          <>
            <div
              ref={mentionAnchorRef}
              aria-hidden
              className="pointer-events-none fixed z-[210] h-px w-px"
              style={{
                top: mentionAnchorPos.top - window.scrollY,
                left: mentionAnchorPos.left - window.scrollX,
              }}
            />
            <LogicReferencePicker
              open={refOpen}
              onClose={() => setRefOpen(false)}
              onSelect={(item) => insertReference(item.insertText, true)}
              questions={referenceQuestions}
              pages={form.pages}
              calculations={form.calculations}
              excludeFieldId={excludeFieldId}
              anchorRef={mentionAnchorRef}
            />
          </>
        ) : null}
      </div>
    </label>
  )
}
