import { useRef, type ReactNode } from 'react'
import { useFormEditor } from '../../dashboard/forms/FormEditorContext'
import { TemplateReferenceButton } from './TemplateReferenceButton'

type ReferenceTextareaFieldProps = {
  label: ReactNode
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
}

/**
 * Zone de texte multiligne avec bouton bleu « + » (références @).
 */
export function ReferenceTextareaField({
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
}: ReferenceTextareaFieldProps) {
  const { questions, form } = useFormEditor()
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  function insertReference(token: string) {
    const el = textareaRef.current
    if (!el) {
      onChange(`${value}${token}`)
      return
    }
    const start = el.selectionStart ?? value.length
    const end = el.selectionEnd ?? value.length
    const next = `${value.slice(0, start)}${token}${value.slice(end)}`
    onChange(next)
    window.requestAnimationFrame(() => {
      el.focus()
      const caret = start + token.length
      el.setSelectionRange(caret, caret)
    })
  }

  return (
    <label className="block">
      {label}
      <div className="relative">
        <textarea
          ref={textareaRef}
          value={value}
          rows={rows}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className="w-full resize-none rounded-lg border border-gray-200 py-2.5 pr-11 pl-3 text-sm text-zinc-900 outline-none focus:border-gray-400"
        />
        <div className="absolute top-2 right-1.5 z-10">
          <TemplateReferenceButton
            onInsert={insertReference}
            questions={questions}
            pages={form.pages}
            calculations={form.calculations}
          />
        </div>
      </div>
    </label>
  )
}
