import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Underline,
} from 'lucide-react'
import type { FormPage, FormQuestion } from '../../dashboard/forms/formData'
import { LogicReferencePicker } from '../logic/LogicReferencePicker'
import type { Calculation } from '../logic/types'
import type { EndingBlockAlignment, EndingBlockLevel } from './endingTypes'
import {
  ensureEndingLinkUrl,
  escapeHtml,
  normalizeEditableEndingHtml,
  toEditableEndingHtml,
} from './sanitizeEndingHtml'
import {
  tokenPillInsertHtml,
  wrapTokensInEditableHtml,
} from '../logic/templateTokenPills'

const COLOR_SWATCHES = [
  '#0f172a',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#ffffff',
]

const HEADING_LEVELS: Array<{ value: EndingBlockLevel; label: string }> = [
  { value: 'h1', label: 'Titre 1' },
  { value: 'h2', label: 'Titre 2' },
  { value: 'h3', label: 'Titre 3' },
  { value: 'h4', label: 'Titre 4' },
  { value: 'h5', label: 'Titre 5' },
  { value: 'body', label: 'Normal' },
]

type ToolbarState = {
  top: number
  left: number
} | null

type EndingInlineRichTextProps = {
  value: string
  onChange: (next: string) => void
  className?: string
  style?: CSSProperties
  multiline?: boolean
  placeholder?: string
  'aria-label'?: string
  /** simple = Merci ; heading = Titre (niveaux + listes + alignement) */
  variant?: 'simple' | 'heading'
  level?: EndingBlockLevel
  onLevelChange?: (level: EndingBlockLevel) => void
  alignment?: EndingBlockAlignment
  onAlignmentChange?: (alignment: EndingBlockAlignment) => void
  /** Si fourni : taper `@` ouvre la popup de références (Fillout). */
  referenceQuestions?: FormQuestion[]
  referencePages?: FormPage[]
  referenceCalculations?: Calculation[]
}

function selectionInside(root: HTMLElement): Range | null {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null
  const range = sel.getRangeAt(0)
  if (!root.contains(range.commonAncestorContainer)) return null
  if (!range.toString().trim()) return null
  return range
}

function rgbToHex(color: string): string {
  const match = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(color)
  if (!match) return color
  const toHex = (n: string) => Number(n).toString(16).padStart(2, '0')
  return `#${toHex(match[1])}${toHex(match[2])}${toHex(match[3])}`
}

function colorFromRange(range: Range): string {
  let node: Node | null = range.commonAncestorContainer
  if (node.nodeType === Node.TEXT_NODE) node = node.parentElement
  if (!(node instanceof Element)) return '#0f172a'
  return rgbToHex(window.getComputedStyle(node).color)
}

function plainTextFromValue(value: string): string {
  if (!value) return ''
  if (typeof document === 'undefined') {
    return value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  }
  const probe = document.createElement('div')
  probe.innerHTML = value
  return (probe.textContent ?? '').replace(/\s+/g, ' ').trim()
}

function applyCommand(command: string, value?: string) {
  document.execCommand(command, false, value)
}

function findAnchorInRange(range: Range): HTMLAnchorElement | null {
  let node: Node | null = range.commonAncestorContainer
  if (node.nodeType === Node.TEXT_NODE) node = node.parentElement
  while (node && node instanceof Element) {
    if (node.tagName === 'A') return node as HTMLAnchorElement
    node = node.parentElement
  }
  return null
}

export function EndingInlineRichText({
  value,
  onChange,
  className = '',
  style,
  multiline = false,
  placeholder,
  'aria-label': ariaLabel,
  variant = 'simple',
  level = 'h1',
  onLevelChange,
  alignment = 'center',
  onAlignmentChange,
  referenceQuestions,
  referencePages = [],
  referenceCalculations = [],
}: EndingInlineRichTextProps) {
  const editableRef = useRef<HTMLDivElement>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const savedRangeRef = useRef<Range | null>(null)
  const focusedRef = useRef(false)
  const mentionAnchorRef = useRef<HTMLDivElement>(null)
  const atCharRangeRef = useRef<Range | null>(null)
  const [toolbar, setToolbar] = useState<ToolbarState>(null)
  const [selectionColor, setSelectionColor] = useState('#0f172a')
  const [showColors, setShowColors] = useState(false)
  const [showLink, setShowLink] = useState(false)
  const [showLevels, setShowLevels] = useState(false)
  const [showAlign, setShowAlign] = useState(false)
  const [linkText, setLinkText] = useState('')
  const [linkUrl, setLinkUrl] = useState('https://')
  const [mentionOpen, setMentionOpen] = useState(false)
  const [mentionAnchorPos, setMentionAnchorPos] = useState({ top: 0, left: 0 })
  const [showPlaceholder, setShowPlaceholder] = useState(() => !plainTextFromValue(value))

  const isHeading = variant === 'heading'
  const referencesEnabled = referenceQuestions != null
  const levelLabel = HEADING_LEVELS.find((item) => item.value === level)?.label ?? 'Titre 1'
  const anyPopover = showColors || showLink || showLevels || showAlign || mentionOpen

  useLayoutEffect(() => {
    const el = editableRef.current
    if (!el || focusedRef.current) return
    const next = wrapTokensInEditableHtml(toEditableEndingHtml(value), {
      questions: referenceQuestions,
      calculations: referenceCalculations,
    })
    if (el.innerHTML !== next) el.innerHTML = next
    setShowPlaceholder(!plainTextFromValue(value))
  }, [value, referenceQuestions, referenceCalculations])

  const syncFromDom = () => {
    const el = editableRef.current
    if (!el) return
    const normalized = normalizeEditableEndingHtml(el.innerHTML)
    // Après effacement, contentEditable laisse souvent <br> → placeholder cassé.
    if (!normalized) {
      if (el.innerHTML !== '') el.innerHTML = ''
      setShowPlaceholder(true)
    } else {
      setShowPlaceholder(false)
    }
    onChange(normalized)
  }

  const restoreSelection = () => {
    const range = savedRangeRef.current
    const el = editableRef.current
    if (!range || !el) return false
    el.focus()
    const sel = window.getSelection()
    if (!sel) return false
    sel.removeAllRanges()
    sel.addRange(range)
    return true
  }

  const updateToolbarPosition = () => {
    const el = editableRef.current
    if (!el) {
      setToolbar(null)
      return
    }
    const range = selectionInside(el)
    if (!range) {
      if (!anyPopover) setToolbar(null)
      return
    }
    savedRangeRef.current = range.cloneRange()
    setSelectionColor(colorFromRange(range))
    const rect = range.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) {
      setToolbar(null)
      return
    }
    setToolbar({
      top: rect.top + window.scrollY - 44,
      left: rect.left + window.scrollX + rect.width / 2,
    })
  }

  useEffect(() => {
    const onSelectionChange = () => {
      if (!focusedRef.current && !toolbar) return
      if (anyPopover) return
      updateToolbarPosition()
    }
    const onScroll = () => {
      if (anyPopover) return
      updateToolbarPosition()
    }
    document.addEventListener('selectionchange', onSelectionChange)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onScroll)
    return () => {
      document.removeEventListener('selectionchange', onSelectionChange)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onScroll)
    }
  }, [toolbar, anyPopover])

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (toolbarRef.current?.contains(target)) return
      if (editableRef.current?.contains(target)) return
      setToolbar(null)
      setShowColors(false)
      setShowLink(false)
      setShowLevels(false)
      setShowAlign(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  const runFormat = (command: string, commandValue?: string) => {
    const el = editableRef.current
    if (!el) return
    restoreSelection()
    el.focus()
    applyCommand(command, commandValue)
    syncFromDom()
    updateToolbarPosition()
  }

  /** Listes Fillout : puce / numéro collés à côté du texte (list-style inside). */
  const runList = (ordered: boolean) => {
    const el = editableRef.current
    if (!el) return
    restoreSelection()
    el.focus()
    applyCommand(ordered ? 'insertOrderedList' : 'insertUnorderedList')
    el.querySelectorAll('ul').forEach((ul) => {
      const node = ul as HTMLElement
      node.style.listStyleType = 'disc'
      node.style.listStylePosition = 'inside'
      node.style.paddingInlineStart = '0'
      node.style.margin = '0.25rem 0'
    })
    el.querySelectorAll('ol').forEach((ol) => {
      const node = ol as HTMLElement
      node.style.listStyleType = 'decimal'
      node.style.listStylePosition = 'inside'
      node.style.paddingInlineStart = '0'
      node.style.margin = '0.25rem 0'
    })
    el.querySelectorAll('li').forEach((li) => {
      ;(li as HTMLElement).style.display = 'list-item'
    })
    syncFromDom()
    updateToolbarPosition()
  }

  const openLinkDialog = () => {
    const range = savedRangeRef.current
    const selected = range?.toString() ?? ''
    const existing = range ? findAnchorInRange(range) : null
    setLinkText(selected)
    setLinkUrl(existing?.getAttribute('href') || 'https://')
    setShowColors(false)
    setShowLevels(false)
    setShowAlign(false)
    setShowLink(true)
  }

  const applyLink = () => {
    const url = ensureEndingLinkUrl(linkUrl)
    if (!url || !restoreSelection()) return
    const text = linkText.trim() || savedRangeRef.current?.toString() || url
    const safeHref = url.replace(/"/g, '')
    const html = `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>`
    applyCommand('insertHTML', html)
    syncFromDom()
    setShowLink(false)
    setLinkUrl('https://')
    setLinkText('')
    updateToolbarPosition()
  }

  /** Capture le `@` juste avant le caret et ouvre la popup Fillout. */
  const openMentionFromCaret = () => {
    if (!referencesEnabled) return
    const el = editableRef.current
    const sel = window.getSelection()
    if (!el || !sel || sel.rangeCount === 0) return
    const caret = sel.getRangeAt(0)
    if (!caret.collapsed || !el.contains(caret.commonAncestorContainer)) return

    const node = caret.startContainer
    const offset = caret.startOffset
    if (node.nodeType !== Node.TEXT_NODE) return
    const text = node.textContent ?? ''
    if (offset < 1 || text[offset - 1] !== '@') return

    const atRange = document.createRange()
    atRange.setStart(node, offset - 1)
    atRange.setEnd(node, offset)
    atCharRangeRef.current = atRange

    const rect = atRange.getBoundingClientRect()
    setMentionAnchorPos({
      top: rect.bottom + window.scrollY,
      left: rect.left + window.scrollX,
    })
    setToolbar(null)
    setShowColors(false)
    setShowLink(false)
    setShowLevels(false)
    setShowAlign(false)
    setMentionOpen(true)
  }

  const insertMentionToken = (token: string) => {
    const el = editableRef.current
    if (!el) return
    el.focus()
    const atRange = atCharRangeRef.current
    const sel = window.getSelection()
    if (atRange && sel) {
      try {
        sel.removeAllRanges()
        sel.addRange(atRange)
        atRange.deleteContents()
      } catch {
        // range périmé — on insère à la fin
      }
    }
    applyCommand('insertHTML', tokenPillInsertHtml(token, {
      questions: referenceQuestions,
      calculations: referenceCalculations,
    }))
    atCharRangeRef.current = null
    setMentionOpen(false)
    syncFromDom()
  }

  return (
    <>
      <div
        ref={editableRef}
        role="textbox"
        aria-label={ariaLabel}
        aria-multiline={multiline || isHeading || undefined}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        data-show-placeholder={showPlaceholder ? 'true' : 'false'}
        className={`ending-inline-rich outline-none [&_a]:underline [&_ul]:!my-1 [&_ul]:!list-inside [&_ul]:!list-disc [&_ol]:!my-1 [&_ol]:!list-inside [&_ol]:!list-decimal [&_li]:!list-item [&_li]:my-0.5 data-[show-placeholder=true]:before:pointer-events-none data-[show-placeholder=true]:before:text-slate-400 data-[show-placeholder=true]:before:content-[attr(data-placeholder)] ${className}`}
        style={style}
        spellCheck={false}
        onFocus={() => {
          focusedRef.current = true
        }}
        onBlur={() => {
          focusedRef.current = false
          if (!mentionOpen) syncFromDom()
        }}
        onInput={syncFromDom}
        onMouseUp={updateToolbarPosition}
        onKeyUp={updateToolbarPosition}
        onClick={(event) => {
          event.stopPropagation()
          const target = event.target as HTMLElement | null
          if (target?.closest('[data-token-remove]')) {
            event.preventDefault()
            target.closest('[data-token]')?.remove()
            syncFromDom()
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            if (multiline || isHeading) {
              applyCommand('insertHTML', '<br>')
              syncFromDom()
            }
            return
          }
          if (referencesEnabled && event.key === '@') {
            // Laisse `@` s’insérer, puis ouvre la popup (Fillout).
            window.setTimeout(() => openMentionFromCaret(), 0)
          }
          if (mentionOpen && event.key === 'Escape') {
            setMentionOpen(false)
          }
        }}
      />

      {referencesEnabled ? (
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
            open={mentionOpen}
            onClose={() => setMentionOpen(false)}
            onSelect={(item) => insertMentionToken(item.insertText)}
            questions={referenceQuestions ?? []}
            pages={referencePages}
            calculations={referenceCalculations}
            anchorRef={mentionAnchorRef}
          />
        </>
      ) : null}

      {toolbar ? (
        <div
          ref={toolbarRef}
          className="fixed z-[200] -translate-x-1/2"
          style={{ top: toolbar.top - window.scrollY, left: toolbar.left - window.scrollX }}
          onMouseDown={(event) => {
            if ((event.target as HTMLElement).closest('input, textarea, button')) return
            event.preventDefault()
          }}
        >
          <div className="flex items-center gap-0.5 rounded-lg bg-[#1e293b] px-1 py-1 text-white shadow-xl">
            {isHeading ? (
              <div className="relative">
                <button
                  type="button"
                  title="Style"
                  className={`flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition ${
                    showLevels ? 'bg-white/20' : 'hover:bg-white/10'
                  }`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setShowColors(false)
                    setShowLink(false)
                    setShowAlign(false)
                    setShowLevels((open) => !open)
                  }}
                >
                  {levelLabel}
                  <ChevronDown className="h-3 w-3 opacity-70" />
                </button>
                {showLevels ? (
                  <div className="absolute left-0 top-full z-10 mt-1 min-w-[140px] overflow-hidden rounded-lg border border-white/10 bg-[#1e293b] py-1 shadow-xl">
                    {HEADING_LEVELS.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        className={`block w-full px-3 py-1.5 text-left text-xs transition hover:bg-white/10 ${
                          level === item.value ? 'font-semibold text-white' : 'text-white/85'
                        }`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          onLevelChange?.(item.value)
                          setShowLevels(false)
                        }}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            <ToolbarButton
              label="Gras"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runFormat('bold')}
            >
              <Bold className="h-3.5 w-3.5" strokeWidth={2.5} />
            </ToolbarButton>
            <ToolbarButton
              label="Italique"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runFormat('italic')}
            >
              <Italic className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton
              label="Souligné"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runFormat('underline')}
            >
              <Underline className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton
              label="Couleur"
              active={showColors}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setShowLink(false)
                setShowLevels(false)
                setShowAlign(false)
                setShowColors((open) => !open)
              }}
            >
              <span className="flex flex-col items-center leading-none">
                <span className="text-[11px] font-semibold">A</span>
                <span
                  className="mt-0.5 h-0.5 w-3 rounded-full"
                  style={{ backgroundColor: selectionColor }}
                />
              </span>
            </ToolbarButton>

            {isHeading ? (
              <>
                <ToolbarButton
                  label="Liste numérotée"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => runList(true)}
                >
                  <ListOrdered className="h-3.5 w-3.5" />
                </ToolbarButton>
                <ToolbarButton
                  label="Liste à puces"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => runList(false)}
                >
                  <List className="h-3.5 w-3.5" />
                </ToolbarButton>
                <div className="relative">
                  <ToolbarButton
                    label="Alignement"
                    active={showAlign}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setShowColors(false)
                      setShowLink(false)
                      setShowLevels(false)
                      setShowAlign((open) => !open)
                    }}
                  >
                    {alignment === 'left' ? (
                      <AlignLeft className="h-3.5 w-3.5" />
                    ) : alignment === 'right' ? (
                      <AlignRight className="h-3.5 w-3.5" />
                    ) : alignment === 'justify' ? (
                      <AlignJustify className="h-3.5 w-3.5" />
                    ) : (
                      <AlignCenter className="h-3.5 w-3.5" />
                    )}
                  </ToolbarButton>
                  {showAlign ? (
                    <div className="absolute left-1/2 top-full z-10 mt-1 flex -translate-x-1/2 flex-col gap-0.5 rounded-lg border border-white/10 bg-[#1e293b] p-1 shadow-xl">
                      {(
                        [
                          { value: 'left' as const, icon: AlignLeft, label: 'Gauche' },
                          { value: 'center' as const, icon: AlignCenter, label: 'Centre' },
                          { value: 'right' as const, icon: AlignRight, label: 'Droite' },
                          { value: 'justify' as const, icon: AlignJustify, label: 'Justifié' },
                        ] as const
                      ).map((item) => (
                        <ToolbarButton
                          key={item.value}
                          label={item.label}
                          active={alignment === item.value}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            onAlignmentChange?.(item.value)
                            setShowAlign(false)
                          }}
                        >
                          <item.icon className="h-3.5 w-3.5" />
                        </ToolbarButton>
                      ))}
                    </div>
                  ) : null}
                </div>
              </>
            ) : null}

            <ToolbarButton
              label="Lien"
              active={showLink}
              onMouseDown={(e) => e.preventDefault()}
              onClick={openLinkDialog}
            >
              <LinkIcon className="h-3.5 w-3.5" />
            </ToolbarButton>
          </div>

          {showColors ? (
            <div className="mt-1 flex flex-wrap gap-1 rounded-lg bg-[#1e293b] p-2 shadow-xl">
              {COLOR_SWATCHES.map((color) => (
                <button
                  key={color}
                  type="button"
                  title={color}
                  className="h-5 w-5 rounded-full border border-white/20"
                  style={{ backgroundColor: color }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    runFormat('foreColor', color)
                    setSelectionColor(color)
                    setShowColors(false)
                  }}
                />
              ))}
              <label className="flex h-5 w-5 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-white/40 text-[10px] text-white/80">
                +
                <input
                  type="color"
                  className="sr-only"
                  onChange={(event) => {
                    runFormat('foreColor', event.target.value)
                    setSelectionColor(event.target.value)
                    setShowColors(false)
                  }}
                />
              </label>
            </div>
          ) : null}

          {showLink ? (
            <div className="mt-2 w-[300px] rounded-xl border border-slate-200 bg-white p-4 text-left shadow-2xl">
              <div className="mb-3 flex items-center gap-2">
                <LinkIcon className="h-4 w-4 text-slate-500" />
                <p className="text-sm font-semibold text-slate-900">Ajouter un lien</p>
              </div>
              <label className="block text-xs font-medium text-slate-500">
                Texte
                <input
                  value={linkText}
                  onChange={(event) => setLinkText(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb]"
                />
              </label>
              <label className="mt-3 block text-xs font-medium text-slate-500">
                URL
                <input
                  value={linkUrl}
                  onChange={(event) => setLinkUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      applyLink()
                    }
                  }}
                  placeholder="https://exemple.com"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb]"
                />
              </label>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  onClick={() => setShowLink(false)}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white hover:bg-slate-800"
                  onClick={applyLink}
                >
                  Enregistrer
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  )
}

function ToolbarButton({
  label,
  active,
  onClick,
  onMouseDown,
  children,
}: {
  label: string
  active?: boolean
  onClick: () => void
  onMouseDown?: (event: MouseEvent) => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={`flex h-7 w-7 items-center justify-center rounded-md transition ${
        active ? 'bg-white/20 text-white' : 'text-white/90 hover:bg-white/10'
      }`}
      onMouseDown={onMouseDown}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
