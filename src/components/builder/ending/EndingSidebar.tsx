import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import { ChevronDown, Loader2, Search, X } from 'lucide-react'
import { listForms } from '../../../api/formApi'
import { toUserFacingErrorMessage } from '../../../api/client'
import type { FormSummary } from '../../../forms/types'
import { ensureHttpsRedirectUrl } from '../../../forms/navigateFormStep'
import { useWorkspace } from '../../../workspace/WorkspaceContext'
import {
  ENDING_BADGE_BASE_CLASS,
  ENDING_BADGE_TONE_CLASS,
  ENDING_CATEGORIES,
  ENDING_ELEMENT_CATALOG,
  ENDING_ELEMENT_MIME,
  ENDING_FEATURE_BADGE_CLASS,
  ENDING_TYPE_OPTIONS,
  normalizeEndingConfig,
  type EndingCatalogElement,
  type EndingConfig,
  type EndingType,
} from './endingTypes'
import { fireEndingConfetti } from './fireEndingConfetti'

export type EndingSidebarProps = {
  endingConfig: EndingConfig
  setEndingConfig: Dispatch<SetStateAction<EndingConfig>> | ((next: EndingConfig) => void)
  /** Ajoute un bloc par id catalogue (clic ou après résolution DnD côté parent). */
  onAddBlock: (elementId: string) => void
  /** Formulaire courant (exclu de la liste « nouveau formulaire »). */
  currentFormId?: number | null
}

function patchConfig(
  setEndingConfig: EndingSidebarProps['setEndingConfig'],
  current: EndingConfig,
  patch: Partial<EndingConfig>,
) {
  const next = normalizeEndingConfig({ ...current, ...patch })
  setEndingConfig(next)
}

function EndingElementBadge({
  element,
  variant = 'grid',
}: {
  element: EndingCatalogElement
  /** `row` = fonctionnalités de page (Fillout horizontal). */
  variant?: 'grid' | 'row'
}) {
  const toneClass = ENDING_BADGE_TONE_CLASS[element.badgeTone]
  const sizeClass = variant === 'row' ? ENDING_FEATURE_BADGE_CLASS : `${ENDING_BADGE_BASE_CLASS} mb-1.5`
  const badgeClass = `${sizeClass} ${toneClass}`
  const iconSize = variant === 'row' ? 16 : 18

  if (element.badgeTone === 'heading' || element.id === 'heading') {
    return (
      <span className={`${badgeClass} text-xs font-bold`} aria-hidden>
        H1
      </span>
    )
  }

  const Icon = element.icon
  if (!Icon) return null

  return (
    <span className={badgeClass} aria-hidden>
      <Icon size={iconSize} strokeWidth={2} />
    </span>
  )
}

export function EndingSidebar({
  endingConfig,
  setEndingConfig,
  onAddBlock,
  currentFormId = null,
}: EndingSidebarProps) {
  const config = normalizeEndingConfig(endingConfig)
  const [query, setQuery] = useState('')
  const { activeWorkspaceId } = useWorkspace()
  const [workspaceForms, setWorkspaceForms] = useState<FormSummary[]>([])
  const [formsLoading, setFormsLoading] = useState(false)
  const [formsError, setFormsError] = useState<string | null>(null)
  const [advancedOpen, setAdvancedOpen] = useState(false)

  const selectableForms = useMemo(
    () =>
      workspaceForms
        .filter((item) => currentFormId == null || item.id !== currentFormId)
        .slice()
        .sort((a, b) => a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' })),
    [workspaceForms, currentFormId],
  )

  const selectedFormId = useMemo(() => {
    const raw = config.targetFormId?.trim() ?? ''
    if (!raw || !/^\d+$/.test(raw)) return ''
    const id = Number(raw)
    return selectableForms.some((form) => form.id === id) ? String(id) : ''
  }, [config.targetFormId, selectableForms])

  useEffect(() => {
    if (config.type !== 'new_form') return
    if (activeWorkspaceId == null) {
      setWorkspaceForms([])
      setFormsError('Aucun espace de travail actif.')
      return
    }

    let cancelled = false
    setFormsLoading(true)
    setFormsError(null)
    void listForms(activeWorkspaceId)
      .then((forms) => {
        if (!cancelled) setWorkspaceForms(forms)
      })
      .catch((err) => {
        if (!cancelled) {
          setWorkspaceForms([])
          setFormsError(toUserFacingErrorMessage(err))
        }
      })
      .finally(() => {
        if (!cancelled) setFormsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [activeWorkspaceId, config.type])

  const filteredByCategory = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ENDING_CATEGORIES.map((category) => {
      const items = ENDING_ELEMENT_CATALOG.filter((item) => {
        if (item.category !== category.id) return false
        if (!q) return true
        return item.label.toLowerCase().includes(q) || item.id.includes(q)
      })
      return { ...category, items }
    }).filter((category) => category.items.length > 0)
  }, [query])

  const selectedHint =
    ENDING_TYPE_OPTIONS.find((option) => option.value === config.type)?.hint ??
    ENDING_TYPE_OPTIONS[0].hint

  function handleTypeChange(type: EndingType) {
    patchConfig(setEndingConfig, config, { type })
    if (type !== 'new_form') setAdvancedOpen(false)
  }

  return (
    <aside className="flex h-full min-h-0 flex-col bg-white">
      <div className="border-b border-gray-200 px-4 py-3">
        <p className="text-sm font-semibold text-slate-900">Paramètres</p>
        <p className="text-xs text-slate-500">Page de fin</p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5">
        {/* Section 1 — Type de fin */}
        <section className="mt-4 space-y-2">
          <p className="text-xs font-semibold text-slate-700">Type de fin</p>
          <div
            role="radiogroup"
            aria-label="Type de fin"
            className="grid grid-cols-3 gap-1 rounded-xl border border-gray-200 bg-slate-50 p-1"
          >
            {ENDING_TYPE_OPTIONS.map((option) => {
              const active = config.type === option.value
              const Icon = option.icon
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleTypeChange(option.value)}
                  className={`flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-center transition ${
                    active
                      ? 'bg-white text-[#2563eb] shadow-sm ring-1 ring-blue-100'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon size={15} strokeWidth={2.25} aria-hidden />
                  <span className="text-[10px] leading-tight font-semibold">{option.label}</span>
                </button>
              )
            })}
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500">{selectedHint}</p>

          {config.type === 'redirect' ? (
            <div className="space-y-1.5 rounded-xl border border-gray-100 bg-slate-50/80 p-3">
              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-slate-600">URL de destination</span>
                <input
                  value={config.redirectUrl ?? ''}
                  onChange={(event) =>
                    patchConfig(setEndingConfig, config, { redirectUrl: event.target.value })
                  }
                  onBlur={() => {
                    const raw = config.redirectUrl?.trim() ?? ''
                    if (!raw) return
                    const normalized = ensureHttpsRedirectUrl(raw)
                    if (normalized !== raw) {
                      patchConfig(setEndingConfig, config, { redirectUrl: normalized })
                    }
                  }}
                  placeholder="https://forms.google.com/... ou https://www.monsite.com/merci"
                  inputMode="url"
                  autoComplete="url"
                  className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
                />
              </label>
              <p className="text-[10px] leading-relaxed text-slate-400">
                Lien complet vers un site ou un formulaire externe.
              </p>
            </div>
          ) : null}

          {config.type === 'new_form' ? (
            <div className="space-y-2 rounded-xl border border-gray-100 bg-slate-50/80 p-3">
              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-slate-600">
                  Choisir un formulaire
                </span>
                <div className="relative">
                  <select
                    value={selectedFormId}
                    disabled={formsLoading || selectableForms.length === 0}
                    onChange={(event) => {
                      const value = event.target.value
                      patchConfig(setEndingConfig, config, {
                        targetFormId: value || undefined,
                      })
                    }}
                    className="w-full appearance-none rounded-lg border border-gray-200 bg-white px-2.5 py-2 pr-8 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                  >
                    <option value="">
                      {formsLoading
                        ? 'Chargement…'
                        : selectableForms.length === 0
                          ? 'Aucun autre formulaire'
                          : 'Sélectionner dans mon espace…'}
                    </option>
                    {selectableForms.map((form) => (
                      <option key={form.id} value={String(form.id)}>
                        {form.title.trim() || `Formulaire #${form.id}`}
                      </option>
                    ))}
                  </select>
                  {formsLoading ? (
                    <Loader2
                      size={14}
                      className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 animate-spin text-slate-400"
                      aria-hidden
                    />
                  ) : null}
                </div>
              </label>

              <p className="text-[10px] leading-relaxed text-slate-400">
                Seuls les formulaires de votre espace de travail sont listés.
              </p>

              {formsError ? (
                <p className="text-[11px] text-rose-600">{formsError}</p>
              ) : null}

              {selectableForms.length === 0 && !formsLoading && !formsError ? (
                <p className="text-[11px] text-slate-500">
                  Créez un second formulaire dans le tableau de bord pour pouvoir l’enchaîner ici.
                </p>
              ) : null}

              <div className="border-t border-gray-200/80 pt-2">
                <button
                  type="button"
                  onClick={() => setAdvancedOpen((open) => !open)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-1 py-1.5 text-left text-[11px] font-semibold text-slate-600 hover:bg-white/80"
                  aria-expanded={advancedOpen}
                >
                  Options avancées
                  <ChevronDown
                    size={14}
                    className={`shrink-0 text-slate-400 transition ${advancedOpen ? 'rotate-180' : ''}`}
                    aria-hidden
                  />
                </button>

                {advancedOpen ? (
                  <label className="mt-2 block space-y-1.5">
                    <span className="text-[11px] font-medium text-slate-600">
                      ID ou chemin manuel
                    </span>
                    <input
                      value={config.targetFormId ?? ''}
                      onChange={(event) =>
                        patchConfig(setEndingConfig, config, {
                          targetFormId: event.target.value || undefined,
                        })
                      }
                      placeholder="Ex: 42 ou /t/42"
                      className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
                    />
                    <p className="text-[10px] leading-relaxed text-slate-400">
                      Réservé aux IDs AgenticForms. Pour Google Forms ou un site web, utilisez
                      « Lien externe ».
                    </p>
                  </label>
                ) : null}
              </div>
            </div>
          ) : null}
        </section>

        {/* Section 2 — Confettis */}
        <section className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-gray-200 px-3 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-800">Confettis</p>
            <p className="text-[11px] text-slate-500">
              Afficher des confettis au chargement de la page de fin.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.confetti}
            onClick={() => {
              const next = !config.confetti
              patchConfig(setEndingConfig, config, { confetti: next })
              if (next) fireEndingConfetti()
            }}
            className={`relative h-6 w-11 shrink-0 rounded-full transition ${
              config.confetti ? 'bg-[#2563eb]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                config.confetti ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </section>

        {/* Section 3 — Recherche */}
        <section className="mt-5">
          <p className="mb-2.5 text-xs font-semibold text-slate-700">Ajouter un élément</p>
          <label className="relative block">
            <Search
              size={14}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher des champs…"
              className="w-full rounded-lg border border-gray-200 py-2 pr-8 pl-8 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Effacer la recherche"
              >
                <X size={14} />
              </button>
            ) : null}
          </label>
        </section>

        {/* Section 4 — Grille d’éléments */}
        <div className="pb-2">
          {filteredByCategory.map((category) => (
            <section key={category.id}>
              <p className="mt-5 mb-3 text-[11px] font-bold tracking-wider text-gray-400 uppercase">
                {category.label}
              </p>
              <div
                className={
                  category.id === 'page_features'
                    ? 'flex flex-col gap-2'
                    : 'grid grid-cols-3 gap-2.5'
                }
              >
                {category.items.map((element) => {
                  const isFeature = Boolean(element.fullWidth)
                  const clickOnly = element.id === 'progress_bar'
                  return (
                    <div
                      key={element.id}
                      role="button"
                      tabIndex={0}
                      draggable={!clickOnly}
                      onDragStart={
                        clickOnly
                          ? undefined
                          : (event) => {
                              event.stopPropagation()
                              try {
                                event.dataTransfer.clearData()
                              } catch {
                                // ignore
                              }
                              event.dataTransfer.setData('text/plain', element.id)
                              event.dataTransfer.setData(ENDING_ELEMENT_MIME, element.id)
                              event.dataTransfer.effectAllowed = 'copy'
                            }
                      }
                      onClick={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        onAddBlock(element.id)
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          onAddBlock(element.id)
                        }
                      }}
                      title={
                        clickOnly
                          ? `${element.label} — cliquez pour ajouter (fixe en haut de page)`
                          : `${element.label} — cliquez ou glissez vers la page`
                      }
                      className={
                        isFeature
                          ? `flex w-full items-center gap-3 rounded-xl border border-[#e5e7eb] bg-white px-3 py-2.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition select-none hover:border-slate-300 hover:shadow-sm ${
                              clickOnly ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
                            }`
                          : `flex min-h-[4.75rem] flex-col items-center justify-center gap-1.5 rounded-xl border border-gray-100 bg-white px-1.5 py-3 text-center shadow-xs transition select-none hover:border-[#2563eb] hover:shadow-sm ${
                              clickOnly ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
                            }`
                      }
                    >
                      <EndingElementBadge
                        element={element}
                        variant={isFeature ? 'row' : 'grid'}
                      />
                      <span
                        className={
                          isFeature
                            ? 'min-w-0 flex-1 truncate text-[13px] leading-snug font-medium text-slate-800'
                            : 'max-w-full px-0.5 text-[11px] leading-tight font-semibold text-gray-800'
                        }
                      >
                        {element.label}
                      </span>
                    </div>
                  )
                })}
              </div>
            </section>
          ))}

          {filteredByCategory.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">Aucun élément trouvé.</p>
          ) : null}
        </div>
      </div>

      <p className="border-t border-gray-200 px-4 py-2.5 text-[10px] text-slate-400">
        Cliquez ou glissez un élément vers la page de fin.
      </p>
    </aside>
  )
}
