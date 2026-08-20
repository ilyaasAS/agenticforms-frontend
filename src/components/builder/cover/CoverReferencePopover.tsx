import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import type { Calculation } from '../logic/types'
import type { FormQuestion } from '../../dashboard/forms/formData'
import type { CoverReferenceItem, CoverReferenceTabId } from './coverTypes'

type CoverReferencePopoverProps = {
  open: boolean
  onClose: () => void
  onInsert: (text: string) => void
  /** Conservé pour compatibilité d’appel — non utilisé (couverture : URL + date seulement). */
  questions?: FormQuestion[]
  calculations?: Calculation[]
  anchorRef: React.RefObject<HTMLElement | null>
}

/** Onglets pertinents pour le bouton de couverture uniquement. */
const TABS: Array<{ id: CoverReferenceTabId; label: string }> = [
  { id: 'url', label: 'Paramètres URL' },
  { id: 'datetime', label: 'Date / Heure' },
]

/** Attribution marketing fréquente. */
const URL_MARKETING_PARAMS: CoverReferenceItem[] = [
  { id: 'utm_source', label: 'utm_source', insertText: '{{url.utm_source}}', hint: 'Attribution' },
  { id: 'utm_medium', label: 'utm_medium', insertText: '{{url.utm_medium}}', hint: 'Attribution' },
  { id: 'utm_campaign', label: 'utm_campaign', insertText: '{{url.utm_campaign}}', hint: 'Attribution' },
]

/** Paramètres utilisateur fréquents (+ alias FR). */
const URL_USER_PARAMS: CoverReferenceItem[] = [
  { id: 'email', label: 'email', insertText: '{{url.email}}', hint: 'Utilisateur' },
  { id: 'firstname', label: 'firstname', insertText: '{{url.firstname}}', hint: 'Utilisateur' },
  { id: 'prenom', label: 'prenom', insertText: '{{url.prenom}}', hint: 'Utilisateur' },
  { id: 'lastname', label: 'lastname', insertText: '{{url.lastname}}', hint: 'Utilisateur' },
  { id: 'nom', label: 'nom', insertText: '{{url.nom}}', hint: 'Utilisateur' },
  { id: 'age', label: 'age', insertText: '{{url.age}}', hint: 'Utilisateur' },
  { id: 'sexe', label: 'sexe', insertText: '{{url.sexe}}', hint: 'Utilisateur' },
  { id: 'ref', label: 'ref', insertText: '{{url.ref}}', hint: 'Référence' },
]

const URL_PARAMS: CoverReferenceItem[] = [...URL_MARKETING_PARAMS, ...URL_USER_PARAMS]

const DATETIME_ITEMS: CoverReferenceItem[] = [
  { id: 'today', label: "Aujourd'hui", insertText: '{{date.today}}' },
  { id: 'yesterday', label: 'Hier', insertText: '{{date.yesterday}}' },
  { id: 'tomorrow', label: 'Demain', insertText: '{{date.tomorrow}}' },
  { id: 'n7', label: 'Dans 7 jours', insertText: '{{date.plus_days:7}}' },
  { id: 'n30', label: 'Dans 30 jours', insertText: '{{date.plus_days:30}}' },
  { id: 'now', label: 'Heure actuelle', insertText: '{{date.now}}' },
]

/** Clé query-string valide : minuscules, sans espaces, [a-z0-9_-]. */
export function sanitizeUrlParamKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '')
    .replace(/_+/g, '_')
    .replace(/^-+|-+$/g, '')
}

export function CoverReferencePopover({
  open,
  onClose,
  onInsert,
  anchorRef,
}: CoverReferencePopoverProps) {
  const customInputId = useId()
  const [tab, setTab] = useState<CoverReferenceTabId>('url')
  const [customOpen, setCustomOpen] = useState(false)
  const [customKey, setCustomKey] = useState('')
  const [customError, setCustomError] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const customInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) {
      setCustomOpen(false)
      setCustomKey('')
      setCustomError(null)
      setTab('url')
      return
    }
    function onDoc(event: MouseEvent) {
      const target = event.target as Node
      if (panelRef.current?.contains(target)) return
      if (anchorRef.current?.contains(target)) return
      onClose()
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (customOpen) {
          setCustomOpen(false)
          setCustomKey('')
          setCustomError(null)
          return
        }
        onClose()
      }
    }
    document.addEventListener('mousedown', onDoc)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      window.removeEventListener('keydown', onKey)
    }
  }, [anchorRef, customOpen, onClose, open])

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

  const items = useMemo((): CoverReferenceItem[] => {
    if (tab === 'datetime') return DATETIME_ITEMS
    return URL_PARAMS
  }, [tab])

  function submitCustomParam() {
    const key = sanitizeUrlParamKey(customKey)
    if (!key) {
      setCustomError('Entrez une clé valide (lettres, chiffres, _ ou -).')
      return
    }
    onInsert(`{{url.${key}}}`)
    setCustomOpen(false)
    setCustomKey('')
    setCustomError(null)
    onClose()
  }

  if (!open) return null

  return (
    <div
      ref={panelRef}
      className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
      role="dialog"
      aria-label="Ajouter une référence"
    >
      <div className="flex max-h-80">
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
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onInsert(item.insertText)
                  onClose()
                }}
                className="flex w-full flex-col rounded-lg px-2.5 py-2 text-left hover:bg-slate-50"
              >
                <span className="truncate text-xs font-semibold text-slate-800">{item.label}</span>
                {item.hint ? (
                  <span className="truncate text-[10px] text-slate-400">{item.hint}</span>
                ) : null}
              </button>
            ))}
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
                      className="min-w-0 flex-1 rounded-md border border-slate-200 px-2 py-1.5 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#2563eb] focus:ring-1 focus:ring-[#2563eb]/30"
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
    </div>
  )
}
