import { useRef, useState, type KeyboardEvent } from 'react'
import type { CoverImagePosition, FormPage, FormQuestion, FormTheme } from '../../dashboard/forms/formData'
import { useAuth } from '../../../auth/AuthContext'
import { contactEnrichmentToRecord, contactFromProfile } from '../../../forms/contactEnrichment'
import { evaluateCalculations } from '../../../forms/calcEvaluate'
import { LogicReferencePicker } from '../logic/LogicReferencePicker'
import type { Calculation } from '../logic/types'
import { getCoverLayout } from './coverTypes'
import { resolveCoverButtonLabel } from './coverButtonText'
import { coverMediaObjectStyle } from './coverImagePosition'
import { SafeCoverImage } from './SafeCoverImage'

type CoverCanvasProps = {
  page: FormPage
  theme: FormTheme
  questions?: FormQuestion[]
  calculations?: Calculation[]
  onTitleChange: (title: string) => void
  onTitleBlur?: () => void
  onDescriptionChange: (description: string) => void
  onDescriptionBlur?: () => void
}

/** Panneau média edge-to-edge (split) — remplit le parent (comme l’aperçu public). */
function MediaPanel({
  url,
  position,
  className = '',
}: {
  url?: string | null
  position?: CoverImagePosition | null
  className?: string
}) {
  if (url) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <SafeCoverImage
          src={url}
          alt=""
          fill
          className="object-cover"
          style={coverMediaObjectStyle(position)}
        />
      </div>
    )
  }
  return (
    <div
      className={`relative flex items-center justify-center bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 ${className}`}
      aria-hidden
    >
      <p className="px-4 text-center text-xs text-white/50">Ajoutez une image dans Paramètres</p>
    </div>
  )
}

function CoverContent({
  page,
  theme,
  questions = [],
  calculations = [],
  align = 'center',
  onTitleChange,
  onTitleBlur,
  onDescriptionChange,
  onDescriptionBlur,
}: CoverCanvasProps & { align?: 'center' | 'left' }) {
  const { user } = useAuth()
  const contact = contactFromProfile(user)
  const calcValues = evaluateCalculations(calculations, {
    answers: {},
    urlParams:
      typeof window !== 'undefined'
        ? Object.fromEntries(new URLSearchParams(window.location.search))
        : {},
    contact: contactEnrichmentToRecord(contact),
  })
  const buttonLabel = resolveCoverButtonLabel(page, {
    questions,
    calculations,
    contact,
    calcValues,
  })
  const textAlign = align === 'center' ? 'text-center' : 'text-left'
  const items = align === 'center' ? 'items-center' : 'items-start'

  const titleRef = useRef<HTMLInputElement | null>(null)
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null)
  const mentionAnchorRef = useRef<HTMLDivElement | null>(null)
  const atIndexRef = useRef<number | null>(null)
  const mentionTargetRef = useRef<'title' | 'description' | null>(null)
  const [refOpen, setRefOpen] = useState(false)
  const [mentionAnchorPos, setMentionAnchorPos] = useState({ top: 0, left: 0 })

  function openMention(
    target: 'title' | 'description',
    el: HTMLInputElement | HTMLTextAreaElement,
  ) {
    const caret = el.selectionStart ?? el.value.length
    if (caret < 1 || el.value[caret - 1] !== '@') return
    atIndexRef.current = caret - 1
    mentionTargetRef.current = target
    const rect = el.getBoundingClientRect()
    setMentionAnchorPos({
      top: rect.bottom + window.scrollY,
      left: rect.left + Math.min(120, rect.width / 2) + window.scrollX,
    })
    setRefOpen(true)
  }

  function insertReference(token: string) {
    const target = mentionTargetRef.current
    const atIndex = atIndexRef.current
    const el = target === 'description' ? descriptionRef.current : titleRef.current
    if (!el || atIndex == null) {
      setRefOpen(false)
      return
    }
    const value = el.value
    const next = `${value.slice(0, atIndex)}${token}${value.slice(atIndex + 1)}`
    if (target === 'description') onDescriptionChange(next)
    else onTitleChange(next)
    atIndexRef.current = null
    mentionTargetRef.current = null
    setRefOpen(false)
    requestAnimationFrame(() => {
      el.focus()
      const caret = atIndex + token.length
      el.setSelectionRange(caret, caret)
    })
  }

  function handleAtKeyDown(
    target: 'title' | 'description',
    event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    if (event.key === '@') {
      const el = event.currentTarget
      window.setTimeout(() => openMention(target, el), 0)
    }
    if (event.key === 'Escape' && refOpen) setRefOpen(false)
  }

  return (
    <div className={`relative z-10 flex w-full max-w-md flex-col ${items} ${textAlign}`}>
      {page.headerImage ? (
        <SafeCoverImage
          src={page.headerImage}
          alt=""
          className="mb-5 max-h-28 w-auto max-w-full object-contain"
        />
      ) : null}
      <input
        ref={titleRef}
        value={page.title}
        onChange={(event) => onTitleChange(event.target.value)}
        onBlur={onTitleBlur}
        onKeyDown={(event) => handleAtKeyDown('title', event)}
        className={`w-full bg-transparent text-3xl font-semibold outline-none placeholder:opacity-40 ${textAlign}`}
        placeholder="Écrivez ici"
        style={{ color: theme.textColor }}
      />
      <textarea
        ref={descriptionRef}
        value={page.description ?? ''}
        onChange={(event) => onDescriptionChange(event.target.value)}
        onBlur={onDescriptionBlur}
        onKeyDown={(event) => handleAtKeyDown('description', event)}
        rows={2}
        className={`mt-3 w-full resize-none bg-transparent text-sm outline-none placeholder:opacity-50 ${textAlign}`}
        placeholder="Description (optionnel)"
        style={{ color: theme.mutedColor }}
      />
      <button
        type="button"
        className="mt-6 rounded-lg px-5 py-2.5 text-sm font-semibold"
        style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
      >
        {buttonLabel}
      </button>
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
        onSelect={(item) => insertReference(item.insertText)}
        questions={[]}
        pages={[]}
        calculations={calculations}
        allowedKinds={['url', 'calculation', 'datetime', 'contact']}
        anchorRef={mentionAnchorRef}
      />
    </div>
  )
}

export function CoverCanvas(props: CoverCanvasProps) {
  const { page } = props
  const layout = getCoverLayout(page)
  const coverImage = page.coverLayoutMedia ?? null
  const coverPosition = page.coverImagePosition ?? null

  // Comme l’aperçu public : hauteur = cadre éditeur (h-full), média en absolute fill
  if (layout === 'split-left') {
    return (
      <div className="flex h-full min-h-0 w-full">
        <MediaPanel
          url={coverImage}
          position={coverPosition}
          className="h-full w-1/2 shrink-0"
        />
        <div className="flex h-full w-1/2 shrink-0 items-center justify-center px-8 py-10">
          <CoverContent {...props} align="left" />
        </div>
      </div>
    )
  }

  if (layout === 'split-right') {
    return (
      <div className="flex h-full min-h-0 w-full">
        <div className="flex h-full w-1/2 shrink-0 items-center justify-center px-8 py-10">
          <CoverContent {...props} align="left" />
        </div>
        <MediaPanel
          url={coverImage}
          position={coverPosition}
          className="h-full w-1/2 shrink-0"
        />
      </div>
    )
  }

  // Full background — image edge-to-edge sous le texte
  if (layout === 'card') {
    return (
      <div className="relative h-full min-h-0 w-full">
        {coverImage ? (
          <SafeCoverImage
            src={coverImage}
            alt=""
            fill
            className="absolute inset-0 h-full w-full object-cover"
            style={coverMediaObjectStyle(coverPosition)}
          />
        ) : (
          <div
            className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950"
            aria-hidden
          />
        )}
        <div className="absolute inset-0 bg-black/35" aria-hidden />
        <div className="relative z-10 flex h-full w-full items-center justify-center px-8 py-12">
          <CoverContent {...props} align="center" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full w-full items-center justify-center px-8 py-10">
      <CoverContent {...props} align="center" />
    </div>
  )
}
