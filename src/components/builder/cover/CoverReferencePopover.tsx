import { useEffect, useMemo, useRef, useState } from 'react'
import type { Calculation } from '../logic/types'
import type { FormQuestion } from '../../dashboard/forms/formData'
import type { CoverReferenceItem, CoverReferenceTabId } from './coverTypes'

type CoverReferencePopoverProps = {
  open: boolean
  onClose: () => void
  onInsert: (text: string) => void
  questions: FormQuestion[]
  calculations: Calculation[]
  anchorRef: React.RefObject<HTMLElement | null>
}

const TABS: Array<{ id: CoverReferenceTabId; label: string }> = [
  { id: 'fields', label: 'Champs' },
  { id: 'url', label: 'Paramètres URL' },
  { id: 'calculations', label: 'Calculs' },
  { id: 'datetime', label: 'Date / Heure' },
  { id: 'contact', label: 'Enrichissement' },
]

const URL_PARAMS: CoverReferenceItem[] = [
  { id: 'utm_source', label: 'utm_source', insertText: '{{url.utm_source}}' },
  { id: 'utm_medium', label: 'utm_medium', insertText: '{{url.utm_medium}}' },
  { id: 'utm_campaign', label: 'utm_campaign', insertText: '{{url.utm_campaign}}' },
  { id: 'ref', label: 'ref', insertText: '{{url.ref}}' },
  { id: 'email', label: 'email', insertText: '{{url.email}}' },
]

const DATETIME_ITEMS: CoverReferenceItem[] = [
  { id: 'today', label: "Aujourd'hui", insertText: '{{date.today}}' },
  { id: 'yesterday', label: 'Hier', insertText: '{{date.yesterday}}' },
  { id: 'tomorrow', label: 'Demain', insertText: '{{date.tomorrow}}' },
  { id: 'n7', label: 'Dans 7 jours', insertText: '{{date.plus_days:7}}' },
  { id: 'n30', label: 'Dans 30 jours', insertText: '{{date.plus_days:30}}' },
  { id: 'now', label: 'Heure actuelle', insertText: '{{date.now}}' },
]

const CONTACT_ITEMS: CoverReferenceItem[] = [
  { id: 'contact_name', label: 'Nom complet', insertText: '{{contact.name}}' },
  { id: 'contact_email', label: 'E-mail', insertText: '{{contact.email}}' },
  { id: 'contact_phone', label: 'Téléphone', insertText: '{{contact.phone}}' },
  { id: 'contact_company', label: 'Entreprise', insertText: '{{contact.company}}' },
]

export function CoverReferencePopover({
  open,
  onClose,
  onInsert,
  questions,
  calculations,
  anchorRef,
}: CoverReferencePopoverProps) {
  const [tab, setTab] = useState<CoverReferenceTabId>('fields')
  const panelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    function onDoc(event: MouseEvent) {
      const target = event.target as Node
      if (panelRef.current?.contains(target)) return
      if (anchorRef.current?.contains(target)) return
      onClose()
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onDoc)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      window.removeEventListener('keydown', onKey)
    }
  }, [anchorRef, onClose, open])

  const items = useMemo((): CoverReferenceItem[] => {
    switch (tab) {
      case 'fields':
        return questions.length
          ? questions.map((question) => ({
              id: `field-${question.id_question}`,
              label: question.texte_question || `Champ ${question.id_question}`,
              insertText: `{{field:${question.id_question}}}`,
              hint: question.type_question,
            }))
          : [{ id: 'no-fields', label: 'Aucun champ pour le moment', insertText: '', hint: 'Ajoutez d’abord des questions' }]
      case 'url':
        return URL_PARAMS
      case 'calculations':
        return calculations.length
          ? calculations.map((calc) => ({
              id: calc.id,
              label: calc.name || 'Calcul',
              insertText: `{{calc:${calc.id}}}`,
              hint: calc.type,
            }))
          : [
              {
                id: 'no-calc',
                label: 'Aucun calcul pour le moment',
                insertText: '',
                hint: 'Créez-en un dans Logic',
              },
            ]
      case 'datetime':
        return DATETIME_ITEMS
      case 'contact':
        return CONTACT_ITEMS
      default:
        return []
    }
  }, [calculations, questions, tab])

  if (!open) return null

  return (
    <div
      ref={panelRef}
      className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
      role="dialog"
      aria-label="Ajouter une référence"
    >
      <div className="flex max-h-72">
        <div className="flex w-[38%] flex-col border-r border-slate-100 bg-slate-50/80 py-1">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-2.5 py-2 text-left text-[11px] font-semibold leading-snug ${
                tab === item.id
                  ? 'bg-white text-[#2563eb] shadow-sm'
                  : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="min-w-0 flex-1 overflow-y-auto p-1.5">
          {items.map((item) => {
            const disabled = !item.insertText
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (!item.insertText) return
                  onInsert(item.insertText)
                  onClose()
                }}
                className="flex w-full flex-col rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 disabled:cursor-default disabled:opacity-60"
              >
                <span className="truncate text-xs font-semibold text-slate-800">{item.label}</span>
                {item.hint ? (
                  <span className="truncate text-[10px] text-slate-400">{item.hint}</span>
                ) : null}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
