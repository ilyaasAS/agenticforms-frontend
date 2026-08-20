import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from 'react'
import { X } from 'lucide-react'
import {
  parseTemplateSegments,
  tokenDisplayLabel,
  type TokenLabelContext,
} from './templateTokenPills'

export type TokenPillsInputHandle = {
  insertToken: (token: string, replaceAt?: boolean) => void
  focus: () => void
}

type TokenPillsInputProps = {
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void
  placeholder?: string
  className?: string
  inputClassName?: string
  labels?: TokenLabelContext
  inputRef?: Ref<HTMLInputElement | null>
  handleRef?: Ref<TokenPillsInputHandle | null>
  /** Sans bordure (libellé canvas / page de fin). */
  plain?: boolean
}

/**
 * Champ texte Fillout : les jetons `{{…}}` s’affichent en pastilles bleues.
 */
export function TokenPillsInput({
  value,
  onChange,
  onBlur,
  onKeyDown,
  placeholder,
  className = '',
  inputClassName = '',
  labels = {},
  inputRef,
  handleRef,
  plain = false,
}: TokenPillsInputProps) {
  const innerRef = useRef<HTMLInputElement | null>(null)
  const [draft, setDraft] = useState(value)

  useEffect(() => setDraft(value), [value])

  function setInputNode(node: HTMLInputElement | null) {
    innerRef.current = node
    if (typeof inputRef === 'function') inputRef(node)
    else if (inputRef) inputRef.current = node
  }

  function commit(next: string) {
    setDraft(next)
    onChange(next)
  }

  function insertToken(token: string, replaceAt = false) {
    const el = innerRef.current
    const source = draft
    if (replaceAt) {
      const at = source.lastIndexOf('@')
      if (at >= 0) {
        commit(`${source.slice(0, at)}${token}${source.slice(at + 1)}`)
        return
      }
    }
    const segs = parseTemplateSegments(source)
    const last = segs[segs.length - 1]
    if (el && last?.type === 'text') {
      const start = el.selectionStart ?? last.text.length
      const end = el.selectionEnd ?? start
      const prefixLen = source.length - last.text.length
      commit(`${source.slice(0, prefixLen + start)}${token}${source.slice(prefixLen + end)}`)
      return
    }
    commit(`${source}${token}`)
    requestAnimationFrame(() => el?.focus())
  }

  useEffect(() => {
    const handle = { insertToken, focus: () => innerRef.current?.focus() }
    if (typeof handleRef === 'function') handleRef(handle)
    else if (handleRef) handleRef.current = handle
  })

  const segments = parseTemplateSegments(draft)
  const onlyEmpty = segments.length === 0
  const tokenCountByRaw = new Map<string, number>()

  return (
    <div
      className={`flex min-h-[38px] w-full cursor-text flex-wrap items-center gap-1 ${
        plain
          ? 'min-h-0 border-0 bg-transparent p-0'
          : 'rounded-lg border border-slate-200 bg-white py-1.5 pl-2.5 pr-10'
      } ${className}`}
      onClick={() => innerRef.current?.focus()}
    >
      {segments.map((segment, index) => {
        if (segment.type === 'text') {
          if (!segment.text) return null
          const isLast = index === segments.length - 1
          if (isLast) return null
          return (
            <span key={`t-${index}`} className="whitespace-pre text-sm text-slate-800">
              {segment.text}
            </span>
          )
        }
        const seen = tokenCountByRaw.get(segment.raw) ?? 0
        tokenCountByRaw.set(segment.raw, seen + 1)
        const occurrence = seen
        return (
          <span
            key={`k-${index}`}
            className="inline-flex max-w-full items-center gap-0.5 rounded-md bg-[#e8f1ff] px-1.5 py-0.5 text-[13px] font-semibold leading-5 text-[#2563eb]"
          >
            <span className="truncate">{tokenDisplayLabel(segment.inner, labels)}</span>
            <button
              type="button"
              className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm text-[11px] font-bold text-slate-400 hover:text-slate-600"
              aria-label="Retirer la référence"
              onClick={(event) => {
                event.stopPropagation()
                let current = 0
                commit(
                  draft.replace(/\{\{\s*[^}]+?\s*\}\}/g, (full) => {
                    if (full !== segment.raw) return full
                    if (current === occurrence) {
                      current += 1
                      return ''
                    }
                    current += 1
                    return full
                  }),
                )
              }}
            >
              <X size={10} strokeWidth={3} className="text-current" />
            </button>
          </span>
        )
      })}
      <input
        ref={setInputNode}
        value={
          segments.length > 0 && segments[segments.length - 1]?.type === 'text'
            ? (segments[segments.length - 1] as { type: 'text'; text: string }).text
            : onlyEmpty
              ? draft
              : ''
        }
        placeholder={segments.some((item) => item.type === 'token') ? '' : placeholder}
        onChange={(event) => {
          const typed = event.target.value
          const last = segments[segments.length - 1]
          if (last?.type === 'text' && segments.length > 1) {
            const prefix = draft.slice(0, draft.length - last.text.length)
            commit(`${prefix}${typed}`)
            return
          }
          if (segments.some((item) => item.type === 'token') && last?.type === 'token') {
            commit(`${draft}${typed}`)
            return
          }
          commit(typed)
        }}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        className={`min-w-[4ch] flex-1 bg-transparent py-0.5 text-sm outline-none ${inputClassName}`}
      />
    </div>
  )
}
