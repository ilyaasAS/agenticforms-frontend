import {
  useRef,
  useState,
  type CSSProperties,
  type FocusEventHandler,
  type KeyboardEvent,
  type MouseEventHandler,
} from 'react'
import type { FormPage, FormQuestion } from '../../dashboard/forms/formData'
import { LogicReferencePicker } from './LogicReferencePicker'
import type { Calculation } from './types'
import { TokenPillsInput, type TokenPillsInputHandle } from './TokenPillsInput'

export type ReferenceTextContext = {
  questions: FormQuestion[]
  pages?: FormPage[]
  calculations?: Calculation[]
  excludeFieldId?: number | null
}

type ReferenceTextInputProps = {
  value: string
  onChange: (value: string) => void
  onBlur?: FocusEventHandler<HTMLInputElement | HTMLTextAreaElement>
  onFocus?: FocusEventHandler<HTMLInputElement | HTMLTextAreaElement>
  onClick?: MouseEventHandler<HTMLInputElement | HTMLTextAreaElement>
  className?: string
  style?: CSSProperties
  placeholder?: string
  'aria-label'?: string
  multiline?: boolean
  rows?: number
  /** Si fourni : taper `@` ouvre la popup de références (Fillout). */
  reference?: ReferenceTextContext | null
}

/**
 * Input / textarea avec trigger `@` → LogicReferencePicker (style Fillout).
 * Les jetons `{{…}}` s’affichent en pastilles bleues.
 */
export function ReferenceTextInput({
  value,
  onChange,
  onBlur,
  onFocus,
  onClick,
  className = '',
  style,
  placeholder,
  'aria-label': ariaLabel,
  multiline = false,
  rows = 2,
  reference = null,
}: ReferenceTextInputProps) {
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  const pillsRef = useRef<TokenPillsInputHandle | null>(null)
  const mentionAnchorRef = useRef<HTMLDivElement | null>(null)
  const [refOpen, setRefOpen] = useState(false)
  const [mentionAnchorPos, setMentionAnchorPos] = useState({ top: 0, left: 0 })

  const enabled = reference != null
  const usePills = enabled && !multiline

  function openMentionFromCaret(el: HTMLInputElement | HTMLTextAreaElement | null) {
    if (!enabled || !el) return
    const caret = el.selectionStart ?? el.value.length
    if (caret < 1 || el.value[caret - 1] !== '@') return
    const rect = el.getBoundingClientRect()
    setMentionAnchorPos({
      top: rect.bottom + window.scrollY,
      left: rect.left + Math.min(140, Math.max(24, rect.width * 0.35)) + window.scrollX,
    })
    setRefOpen(true)
  }

  function insertToken(token: string) {
    if (usePills) {
      pillsRef.current?.insertToken(token, true)
      setRefOpen(false)
      return
    }
    const el = inputRef.current
    if (!el) {
      setRefOpen(false)
      return
    }
    const start = el.selectionStart ?? el.value.length
    const end = el.selectionEnd ?? el.value.length
    const at = el.value.lastIndexOf('@', Math.max(0, start - 1))
    const from = at >= 0 ? at : start
    const next = `${el.value.slice(0, from)}${token}${el.value.slice(end)}`
    onChange(next)
    setRefOpen(false)
    requestAnimationFrame(() => {
      el.focus()
      const caret = from + token.length
      el.setSelectionRange(caret, caret)
    })
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (enabled && event.key === '@') {
      window.setTimeout(() => openMentionFromCaret(event.currentTarget), 0)
    }
    if (refOpen && event.key === 'Escape') setRefOpen(false)
  }

  const picker =
    enabled ? (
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
          onSelect={(item) => insertToken(item.insertText)}
          questions={reference.questions}
          pages={reference.pages ?? []}
          calculations={reference.calculations ?? []}
          excludeFieldId={reference.excludeFieldId}
          anchorRef={mentionAnchorRef}
        />
      </>
    ) : null

  if (usePills) {
    return (
      <div className="relative min-w-0 w-full">
        <TokenPillsInput
          value={value}
          onChange={onChange}
          onBlur={onBlur as never}
          placeholder={placeholder}
          plain
          className={className}
          inputClassName={className}
          labels={{
            questions: reference.questions,
            calculations: reference.calculations,
          }}
          handleRef={pillsRef}
          onKeyDown={handleKeyDown}
        />
        {picker}
      </div>
    )
  }

  const shared = {
    value,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
    onBlur,
    onFocus,
    onClick,
    onKeyDown: handleKeyDown,
    className,
    style,
    placeholder,
    'aria-label': ariaLabel,
  }

  return (
    <div className="relative min-w-0 w-full">
      {multiline ? (
        <textarea
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          rows={rows}
          {...shared}
        />
      ) : (
        <input ref={inputRef as React.RefObject<HTMLInputElement>} {...shared} />
      )}
      {picker}
    </div>
  )
}
