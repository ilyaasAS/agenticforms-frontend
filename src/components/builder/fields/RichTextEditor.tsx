import { useEffect, useRef, type CSSProperties } from 'react'
import {
  Bold,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Strikethrough,
} from 'lucide-react'
import {
  normalizeEditableRichTextHtml,
  toEditableRichTextHtml,
} from './richTextField'

type RichTextEditorProps = {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  className?: string
  style?: CSSProperties
  toolbarStyle?: CSSProperties
  editorStyle?: CSSProperties
  minHeight?: number
  readOnly?: boolean
  'aria-label'?: string
}

function applyCommand(command: string, value?: string) {
  document.execCommand(command, false, value)
}

function wrapSelectionWithTag(tagName: string) {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return
  const range = sel.getRangeAt(0)
  const wrapper = document.createElement(tagName)
  try {
    range.surroundContents(wrapper)
  } catch {
    const frag = range.extractContents()
    wrapper.appendChild(frag)
    range.insertNode(wrapper)
  }
  sel.removeAllRanges()
  const next = document.createRange()
  next.selectNodeContents(wrapper)
  next.collapse(false)
  sel.addRange(next)
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = '',
  className = '',
  style,
  toolbarStyle,
  editorStyle,
  minHeight = 120,
  readOnly = false,
  'aria-label': ariaLabel,
}: RichTextEditorProps) {
  const editableRef = useRef<HTMLDivElement>(null)
  const focusedRef = useRef(false)

  useEffect(() => {
    const el = editableRef.current
    if (!el || focusedRef.current) return
    const next = toEditableRichTextHtml(value)
    if (el.innerHTML !== next) el.innerHTML = next
  }, [value])

  function commitFromDom() {
    const el = editableRef.current
    if (!el) return
    onChange(normalizeEditableRichTextHtml(el.innerHTML))
  }

  function run(command: string, arg?: string) {
    if (readOnly) return
    editableRef.current?.focus()
    applyCommand(command, arg)
    commitFromDom()
  }

  function runCode() {
    if (readOnly) return
    editableRef.current?.focus()
    wrapSelectionWithTag('code')
    commitFromDom()
  }

  const btnClass =
    'flex h-8 w-8 items-center justify-center rounded-md text-current opacity-80 transition hover:bg-black/10 hover:opacity-100'

  return (
    <div
      className={`overflow-hidden rounded-xl border ${className}`}
      style={style}
      onClick={(event) => event.stopPropagation()}
    >
      <div
        className="flex flex-wrap items-center gap-0.5 border-b px-2 py-1.5"
        style={toolbarStyle}
      >
        <button
          type="button"
          className={btnClass}
          disabled={readOnly}
          onMouseDown={(event) => {
            event.preventDefault()
            run('bold')
          }}
          aria-label="Gras"
          title="Gras"
        >
          <Bold size={15} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          className={btnClass}
          disabled={readOnly}
          onMouseDown={(event) => {
            event.preventDefault()
            run('italic')
          }}
          aria-label="Italique"
          title="Italique"
        >
          <Italic size={15} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          className={btnClass}
          disabled={readOnly}
          onMouseDown={(event) => {
            event.preventDefault()
            run('strikeThrough')
          }}
          aria-label="Barré"
          title="Barré"
        >
          <Strikethrough size={15} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          className={btnClass}
          disabled={readOnly}
          onMouseDown={(event) => {
            event.preventDefault()
            runCode()
          }}
          aria-label="Code"
          title="Code"
        >
          <Code2 size={15} strokeWidth={2.5} />
        </button>
        <span className="mx-1 h-4 w-px bg-current opacity-20" aria-hidden />
        <button
          type="button"
          className={`${btnClass} text-[11px] font-bold`}
          disabled={readOnly}
          onMouseDown={(event) => {
            event.preventDefault()
            run('formatBlock', 'h1')
          }}
          aria-label="Titre 1"
          title="Titre 1"
        >
          <Heading1 size={15} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          className={btnClass}
          disabled={readOnly}
          onMouseDown={(event) => {
            event.preventDefault()
            run('formatBlock', 'h2')
          }}
          aria-label="Titre 2"
          title="Titre 2"
        >
          <Heading2 size={15} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          className={btnClass}
          disabled={readOnly}
          onMouseDown={(event) => {
            event.preventDefault()
            run('formatBlock', 'h3')
          }}
          aria-label="Titre 3"
          title="Titre 3"
        >
          <Heading3 size={15} strokeWidth={2.5} />
        </button>
        <span className="mx-1 h-4 w-px bg-current opacity-20" aria-hidden />
        <button
          type="button"
          className={btnClass}
          disabled={readOnly}
          onMouseDown={(event) => {
            event.preventDefault()
            run('insertUnorderedList')
          }}
          aria-label="Liste à puces"
          title="Liste à puces"
        >
          <List size={15} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          className={btnClass}
          disabled={readOnly}
          onMouseDown={(event) => {
            event.preventDefault()
            run('insertOrderedList')
          }}
          aria-label="Liste numérotée"
          title="Liste numérotée"
        >
          <ListOrdered size={15} strokeWidth={2.5} />
        </button>
      </div>
      <div
        ref={editableRef}
        contentEditable={!readOnly}
        suppressContentEditableWarning
        role="textbox"
        aria-multiline
        aria-label={ariaLabel}
        data-placeholder={placeholder}
        className="rich-text-editor px-4 py-3 text-base outline-none empty:before:pointer-events-none empty:before:text-current empty:before:opacity-40 empty:before:content-[attr(data-placeholder)]"
        style={{ minHeight, ...editorStyle }}
        onFocus={() => {
          focusedRef.current = true
        }}
        onBlur={() => {
          focusedRef.current = false
          commitFromDom()
        }}
        onInput={() => commitFromDom()}
      />
    </div>
  )
}
