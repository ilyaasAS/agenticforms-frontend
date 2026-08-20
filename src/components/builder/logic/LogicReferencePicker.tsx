import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Calendar,
  Calculator,
  FileText,
  Link as LinkIcon,
  Plus,
  Search,
  User,
  type LucideIcon,
} from 'lucide-react'
import type { FormPage, FormQuestion } from '../../dashboard/forms/formData'
import { pageNavLabel } from '../../dashboard/forms/formData'
import type { Calculation } from './types'
import { ELEMENT_BADGE_TONE_CLASS, ELEMENT_CATALOG, type ElementBadgeTone } from '../elements/elementCatalog'
import { isDisplayFieldType } from '../fields/FormFieldDisplayPreview'
import { sanitizeUrlParamKey } from '../cover/CoverReferencePopover'
import type { VisibilityRefKind } from '../../../forms/visibilityLogic'

export type LogicReferenceSelection = {
  kind: VisibilityRefKind
  id: string
  label: string
  insertText: string
  hint?: string
}

type PickerListItem = LogicReferenceSelection & {
  icon?: LucideIcon
  tone?: ElementBadgeTone
}

type PickerGroup = {
  title: string
  items: PickerListItem[]
}

type TabId = VisibilityRefKind

type LogicReferencePickerProps = {
  open: boolean
  onClose: () => void
  onSelect: (item: LogicReferenceSelection) => void
  questions: FormQuestion[]
  pages?: FormPage[]
  calculations?: Calculation[]
  excludeFieldId?: number | null
  allowedKinds?: VisibilityRefKind[]
  anchorRef: React.RefObject<HTMLElement | null>
}

const TABS: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
  { id: 'field', label: 'Champs', icon: FileText },
  { id: 'url', label: 'Paramètres URL', icon: LinkIcon },
  { id: 'calculation', label: 'Calculs', icon: Calculator },
  { id: 'datetime', label: 'Date / Heure', icon: Calendar },
  { id: 'contact', label: 'Utilisateur', icon: User },
]

const URL_ITEMS: LogicReferenceSelection[] = [
  { kind: 'url', id: 'utm_source', label: 'utm_source', insertText: '{{url.utm_source}}', hint: 'Attribution' },
  { kind: 'url', id: 'utm_medium', label: 'utm_medium', insertText: '{{url.utm_medium}}', hint: 'Attribution' },
  { kind: 'url', id: 'utm_campaign', label: 'utm_campaign', insertText: '{{url.utm_campaign}}', hint: 'Attribution' },
  { kind: 'url', id: 'email', label: 'email', insertText: '{{url.email}}', hint: 'Utilisateur' },
  { kind: 'url', id: 'firstname', label: 'firstname', insertText: '{{url.firstname}}', hint: 'Utilisateur' },
  { kind: 'url', id: 'prenom', label: 'prenom', insertText: '{{url.prenom}}', hint: 'Utilisateur' },
  { kind: 'url', id: 'lastname', label: 'lastname', insertText: '{{url.lastname}}', hint: 'Utilisateur' },
  { kind: 'url', id: 'nom', label: 'nom', insertText: '{{url.nom}}', hint: 'Utilisateur' },
  { kind: 'url', id: 'age', label: 'age', insertText: '{{url.age}}', hint: 'Utilisateur' },
  { kind: 'url', id: 'sexe', label: 'sexe', insertText: '{{url.sexe}}', hint: 'Utilisateur' },
  { kind: 'url', id: 'ref', label: 'ref', insertText: '{{url.ref}}', hint: 'Référence' },
]

const DATETIME_ITEMS: LogicReferenceSelection[] = [
  { kind: 'datetime', id: 'today', label: "Aujourd'hui", insertText: '{{date.today}}' },
  { kind: 'datetime', id: 'yesterday', label: 'Hier', insertText: '{{date.yesterday}}' },
  { kind: 'datetime', id: 'tomorrow', label: 'Demain', insertText: '{{date.tomorrow}}' },
  { kind: 'datetime', id: 'n7', label: 'Dans 7 jours', insertText: '{{date.plus_days:7}}' },
  { kind: 'datetime', id: 'n30', label: 'Dans 30 jours', insertText: '{{date.plus_days:30}}' },
  { kind: 'datetime', id: 'now', label: 'Heure actuelle', insertText: '{{date.now}}' },
]

const CONTACT_ITEMS: LogicReferenceSelection[] = [
  { kind: 'contact', id: 'name', label: 'Nom', insertText: '{{contact.name}}' },
  { kind: 'contact', id: 'email', label: 'E-mail', insertText: '{{contact.email}}' },
  { kind: 'contact', id: 'phone', label: 'Téléphone', insertText: '{{contact.phone}}' },
  { kind: 'contact', id: 'company', label: 'Entreprise', insertText: '{{contact.company}}' },
]

function catalogForQuestion(question: FormQuestion) {
  return (
    ELEMENT_CATALOG.find((item) => item.id === question.uiComponent) ??
    ELEMENT_CATALOG.find((item) => item.fieldType === question.fieldType)
  )
}

function isAnswerableQuestion(question: FormQuestion, excludeFieldId?: number | null): boolean {
  if (excludeFieldId != null && question.id_question === excludeFieldId) return false
  const type = question.fieldType
  if (!type) return true
  if (isDisplayFieldType(type)) return false
  if (type === 'CAPTCHA' || type === 'SECTION_COLLAPSE' || type === 'PROGRESS_BAR') return false
  return true
}

export function LogicReferencePicker({
  open,
  onClose,
  onSelect,
  questions,
  pages = [],
  calculations = [],
  excludeFieldId = null,
  allowedKinds,
  anchorRef,
}: LogicReferencePickerProps) {
  const panelRef = useRef<HTMLDivElement | null>(null)
  const customInputRef = useRef<HTMLInputElement | null>(null)
  const customInputId = useId()
  const visibleTabs = useMemo(
    () => (allowedKinds?.length ? TABS.filter((tab) => allowedKinds.includes(tab.id)) : TABS),
    [allowedKinds],
  )
  const defaultTab = visibleTabs[0]?.id ?? 'field'
  const [tab, setTab] = useState<TabId>(defaultTab)
  const [query, setQuery] = useState('')
  const [customOpen, setCustomOpen] = useState(false)
  const [customKey, setCustomKey] = useState('')
  const [customError, setCustomError] = useState<string | null>(null)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  useEffect(() => {
    if (!open) {
      setTab(defaultTab)
      setQuery('')
      setCustomOpen(false)
      setCustomKey('')
      setCustomError(null)
      return
    }
    setTab((current) =>
      visibleTabs.some((item) => item.id === current) ? current : defaultTab,
    )
    function place() {
      const rect = anchorRef.current?.getBoundingClientRect()
      const width = 280
      const estimatedHeight = Math.min(
        280,
        Math.max(160, panelRef.current?.offsetHeight ?? 200),
      )
      let left = rect?.left ?? 16
      if (left + width > window.innerWidth - 12) left = Math.max(12, window.innerWidth - width - 12)
      if (left < 12) left = 12
      // Préférer l’ouverture au-dessus de l’ancre (Fillout-like / moins de collision avec le footer).
      const gap = 6
      let top = (rect?.top ?? 80) - estimatedHeight - gap
      if (top < 12) {
        // Pas assez de place en haut → bas.
        top = (rect?.bottom ?? 80) + gap
      }
      setPos({ top, left })
    }
    place()
    const raf = requestAnimationFrame(place)
    function onDoc(event: MouseEvent) {
      const target = event.target as Node
      if (panelRef.current?.contains(target)) return
      if (anchorRef.current?.contains(target)) return
      onClose()
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    const timer = window.setTimeout(() => {
      document.addEventListener('mousedown', onDoc)
    }, 0)
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', place)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      document.removeEventListener('mousedown', onDoc)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', place)
    }
  }, [anchorRef, defaultTab, onClose, open, visibleTabs])

  useEffect(() => {
    if (tab !== 'url') {
      setCustomOpen(false)
      setCustomKey('')
      setCustomError(null)
    }
  }, [tab])

  useEffect(() => {
    if (!customOpen) return
    requestAnimationFrame(() => customInputRef.current?.focus())
  }, [customOpen])

  const fieldGroups = useMemo(() => {
    const usable = questions.filter((question) => isAnswerableQuestion(question, excludeFieldId))
    const contentPages = pages.filter((page) => page.type !== 'cover' && page.type !== 'ending')
    if (contentPages.length === 0) {
      return [{ title: 'Page', items: usable }]
    }
    const used = new Set<number>()
    const groups: Array<{ title: string; items: FormQuestion[] }> = []
    for (const page of contentPages) {
      const fromOrder = (page.canvasOrder ?? [])
        .filter((item): item is { kind: 'field'; id: number } => item.kind === 'field')
        .map((item) => item.id)
      const ids = fromOrder.length > 0 ? fromOrder : page.questions.map((item) => item.id_question)
      const items = ids
        .map((id) => usable.find((question) => question.id_question === id))
        .filter((item): item is FormQuestion => item != null)
      items.forEach((item) => used.add(item.id_question))
      if (items.length > 0) {
        groups.push({ title: pageNavLabel(page), items })
      }
    }
    const leftover = usable.filter((item) => !used.has(item.id_question))
    if (leftover.length > 0) groups.push({ title: 'Autres champs', items: leftover })
    return groups
  }, [excludeFieldId, pages, questions])

  const filtered = useMemo((): PickerGroup[] => {
    const needle = query.trim().toLowerCase()
    const match = (label: string) => !needle || label.toLowerCase().includes(needle)

    if (tab === 'field') {
      return fieldGroups
        .map((group) => ({
          title: group.title,
          items: group.items
            .filter((question) => match(question.texte_question || 'Question'))
            .map((question) => {
              const catalog = catalogForQuestion(question)
              return {
                kind: 'field' as const,
                id: String(question.id_question),
                label: question.texte_question?.trim() || 'Saisissez votre question ici',
                insertText: `{{field:${question.id_question}}}`,
                icon: catalog?.icon,
                tone: catalog?.badgeTone,
              }
            }),
        }))
        .filter((group) => group.items.length > 0)
    }

    const list =
      tab === 'url'
        ? URL_ITEMS
        : tab === 'datetime'
          ? DATETIME_ITEMS
          : tab === 'contact'
            ? CONTACT_ITEMS
            : calculations.map((calc) => ({
                kind: 'calculation' as const,
                id: calc.id,
                label: calc.name?.trim() || 'Calcul',
                insertText: `{{calc:${calc.id}}}`,
              }))

    const items = list.filter((item) => match(item.label))
    const title =
      tab === 'url'
        ? 'Paramètres URL'
        : tab === 'datetime'
          ? 'Date / Heure'
          : tab === 'contact'
            ? 'Utilisateur'
            : 'Calculs'
    return items.length > 0 ? [{ title, items }] : []
  }, [calculations, fieldGroups, query, tab])

  if (!open) return null

  function submitCustomParam() {
    const key = sanitizeUrlParamKey(customKey)
    if (!key) {
      setCustomError('Entrez une clé valide (lettres, chiffres, _ ou -).')
      return
    }
    onSelect({
      kind: 'url',
      id: key,
      label: key,
      insertText: `{{url.${key}}}`,
    })
    onClose()
  }

  return createPortal(
    <div
      ref={panelRef}
      data-conditional-logic-builder
      data-form-settings-panel
      className="fixed z-[200] w-[280px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
      style={{ top: pos.top, left: pos.left }}
      role="dialog"
      aria-modal="true"
      aria-label="Sélectionner une référence"
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div className="flex items-center gap-2 border-b border-slate-100 px-2.5 py-2">
        <Search size={14} className="shrink-0 text-slate-400" aria-hidden />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Recherche..."
          className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
          autoFocus
        />
      </div>
      <div className="flex items-stretch">
        <div className="flex w-10 shrink-0 flex-col items-center gap-1 border-r border-slate-100 bg-slate-50 py-2">
          {visibleTabs.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                onClick={() => setTab(item.id)}
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:bg-white/80 hover:text-slate-700'
                }`}
              >
                <Icon size={16} strokeWidth={2} aria-hidden />
              </button>
            )
          })}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="max-h-56 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              tab === 'field' && !query.trim() ? (
                <div className="px-3 py-4 text-center">
                  <p className="text-sm font-semibold text-slate-800">Aucune référence trouvée pour le moment</p>
                  <p className="mt-1 text-xs text-slate-500">Essayez d&apos;ajouter des champs à votre formulaire.</p>
                </div>
              ) : tab === 'calculation' && !query.trim() ? (
                <div className="px-3 py-4 text-center">
                  <p className="text-sm font-semibold text-slate-800">Aucun calcul pour le moment</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Utilisez les calculs pour les prix, scores ou toute variable dynamique.
                  </p>
                </div>
              ) : (
                <p className="px-2 py-4 text-center text-xs text-slate-500">Aucun résultat</p>
              )
            ) : (
              filtered.map((group) => (
                <div key={group.title} className="mb-1 last:mb-0">
                  <p className="px-2 py-1 text-[11px] font-semibold text-slate-500">{group.title}</p>
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const tone = item.tone
                    return (
                      <button
                        key={`${item.kind}-${item.id}`}
                        type="button"
                        onClick={() => {
                          onSelect(item)
                          onClose()
                        }}
                        className="flex w-full flex-col rounded-lg px-2 py-1.5 text-left hover:bg-slate-50"
                      >
                        <span className="flex items-center gap-2">
                          {Icon ? (
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                                tone ? ELEMENT_BADGE_TONE_CLASS[tone] : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              <Icon size={14} strokeWidth={2} aria-hidden />
                            </span>
                          ) : null}
                          <span className="truncate text-sm font-medium text-slate-800">{item.label}</span>
                        </span>
                        {item.hint ? (
                          <span className="truncate pl-8 text-[10px] text-slate-400">{item.hint}</span>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              ))
            )}
          </div>
          {tab === 'url' ? (
            <div className="border-t border-slate-100 p-2">
              {customOpen ? (
                <form
                  className="space-y-1.5"
                  onSubmit={(event) => {
                    event.preventDefault()
                    submitCustomParam()
                  }}
                >
                  <label htmlFor={customInputId} className="block text-[10px] font-semibold text-slate-500">
                    Clé du paramètre
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      ref={customInputRef}
                      id={customInputId}
                      value={customKey}
                      onChange={(event) => {
                        setCustomKey(event.target.value)
                        setCustomError(null)
                      }}
                      placeholder="ex: ref_code"
                      className="min-w-0 flex-1 rounded-md border border-slate-200 px-2 py-1.5 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#2563eb]"
                      autoComplete="off"
                      spellCheck={false}
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-md bg-zinc-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-zinc-800"
                    >
                      Valider
                    </button>
                  </div>
                  {customError ? (
                    <p className="text-[10px] text-rose-600">{customError}</p>
                  ) : (
                    <p className="text-[10px] text-slate-400">
                      Exemple : ref_code devient {'{{url.ref_code}}'}
                    </p>
                  )}
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setCustomOpen(true)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-2 py-2 text-[11px] font-semibold text-slate-700 hover:border-slate-400 hover:bg-slate-50"
                >
                  <Plus size={14} strokeWidth={2.5} />
                  Paramètre personnalisé
                </button>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  )
}
