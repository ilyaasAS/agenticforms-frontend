import { ChevronDown, X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { FormPage, FormQuestion } from '../../dashboard/forms/formData'
import { reviewFieldDisplayLabel, collectReviewSchedulingPages } from './buildReviewRows'
import { schedulingPageReviewLabel } from '../scheduling/schedulingMeta'
import { ElementLogicFields } from '../logic/ElementLogicSection'
import {
  DEFAULT_REVIEW_CONFIG,
  normalizeReviewConfig,
  type ReviewButtonAlignment,
  type ReviewConfig,
} from './reviewTypes'

export type ReviewSettingsPart = 'summary' | 'button'

type ReviewSettingsPanelProps = {
  page: FormPage
  part: ReviewSettingsPart
  /** Tous les champs collectés (pages formulaire + créneaux). */
  formQuestions: FormQuestion[]
  /** Pages du formulaire (pour libellés créneau). */
  pages?: FormPage[]
  onChange: (patch: Partial<FormPage>) => void
  onClose: () => void
}

/** Icônes flèches Fillout : ← | →|← | → | ←|→ */
function AlignArrowIcon({ kind }: { kind: ReviewButtonAlignment }) {
  const common = {
    width: 18,
    height: 14,
    viewBox: '0 0 18 14',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  if (kind === 'left') {
    return (
      <svg {...common}>
        <path d="M15 7H3" />
        <path d="M7 3L3 7l4 4" />
      </svg>
    )
  }
  if (kind === 'right') {
    return (
      <svg {...common}>
        <path d="M3 7h12" />
        <path d="M11 3l4 4-4 4" />
      </svg>
    )
  }
  if (kind === 'center') {
    return (
      <svg {...common}>
        <path d="M9 2v10" />
        <path d="M2 7h5" />
        <path d="M5 4.5L7.5 7 5 9.5" />
        <path d="M16 7h-5" />
        <path d="M13 4.5L10.5 7 13 9.5" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path d="M9 2v10" />
      <path d="M7.5 7H2" />
      <path d="M5 4.5L2.5 7 5 9.5" />
      <path d="M10.5 7H16" />
      <path d="M13 4.5L15.5 7 13 9.5" />
    </svg>
  )
}

function AlignButtons({
  value,
  onChange,
}: {
  value: ReviewButtonAlignment
  onChange: (next: ReviewButtonAlignment) => void
}) {
  const items: Array<{ id: ReviewButtonAlignment; label: string }> = [
    { id: 'left', label: 'Gauche' },
    { id: 'center', label: 'Centre' },
    { id: 'right', label: 'Droite' },
    { id: 'stretch', label: 'Étirer' },
  ]
  return (
    <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-white">
      {items.map((item, index) => {
        const active = value === item.id
        return (
          <button
            key={item.id}
            type="button"
            title={item.label}
            aria-pressed={active}
            onClick={() => onChange(item.id)}
            className={`flex h-9 flex-1 items-center justify-center transition ${
              index > 0 ? 'border-l border-slate-200' : ''
            } ${
              active
                ? 'bg-white text-slate-900 ring-1 ring-inset ring-slate-900'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <AlignArrowIcon kind={item.id} />
          </button>
        )
      })}
    </div>
  )
}

function SettingsAccordion({
  title,
  defaultOpen = true,
  children,
}: {
  title: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  return (
    <details
      open={defaultOpen}
      className="group rounded-xl border border-slate-200 bg-white open:pb-0"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          size={16}
          className="shrink-0 text-slate-400 transition group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="border-t border-slate-100 px-3 py-3">{children}</div>
    </details>
  )
}

/** Panneau paramètres blocs Revoir / Bouton (à droite). */
export function ReviewSettingsPanel({
  page,
  part,
  formQuestions,
  pages = [],
  onChange,
  onClose,
}: ReviewSettingsPanelProps) {
  const config = normalizeReviewConfig(page.reviewConfig)
  const schedulingPages = collectReviewSchedulingPages(pages)

  function questionLabel(q: FormQuestion): string {
    const owner = pages.find((p) => p.questions.some((item) => item.id_question === q.id_question))
    return reviewFieldDisplayLabel(q, owner) || `Champ ${q.id_question}`
  }

  function updateConfig(patch: Partial<ReviewConfig>) {
    onChange({
      reviewConfig: { ...config, ...patch },
    })
  }

  const selectedIds =
    config.visibleFieldIds == null
      ? new Set(formQuestions.map((q) => q.id_question))
      : new Set(config.visibleFieldIds)

  function toggleField(fieldId: number, checked: boolean) {
    const next = new Set(selectedIds)
    if (checked) next.add(fieldId)
    else next.delete(fieldId)
    const allIds = formQuestions.map((q) => q.id_question)
    const isAll =
      allIds.length > 0 && allIds.every((id) => next.has(id)) && next.size === allIds.length
    updateConfig({
      visibleFieldIds: isAll ? null : [...next],
    })
  }

  if (part === 'button') {
    return (
      <aside
        data-review-settings-panel
        className="flex h-full w-80 shrink-0 flex-col border-l border-slate-200 bg-white"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <p className="text-sm font-semibold text-slate-900">Bouton</p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-700"
            aria-label="Fermer"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-4 py-4">
          <SettingsAccordion title="Basique" defaultOpen>
            <div className="space-y-4">
              <label className="block">
                <span className="text-sm font-medium text-slate-800">Texte du bouton</span>
                <input
                  type="text"
                  value={config.submitButtonText}
                  onChange={(e) => updateConfig({ submitButtonText: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  placeholder={DEFAULT_REVIEW_CONFIG.submitButtonText}
                />
              </label>

              <div>
                <p className="mb-1.5 text-sm font-medium text-slate-800">Alignement</p>
                <AlignButtons
                  value={config.submitButtonAlign}
                  onChange={(submitButtonAlign) => updateConfig({ submitButtonAlign })}
                />
              </div>

              <label className="block">
                <span className="text-sm font-medium text-slate-800">Couleur de fond</span>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="color"
                    value={config.submitButtonBg ?? '#2563eb'}
                    onChange={(e) => updateConfig({ submitButtonBg: e.target.value })}
                    className="h-9 w-12 cursor-pointer rounded border border-slate-200 bg-white p-1"
                    aria-label="Couleur de fond du bouton"
                  />
                  <input
                    type="text"
                    value={config.submitButtonBg ?? ''}
                    onChange={(e) =>
                      updateConfig({
                        submitButtonBg: e.target.value.trim() || null,
                      })
                    }
                    placeholder="Thème (vide)"
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </label>

              <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 px-3 py-2.5">
                <span className="text-sm text-slate-800">Bouton Passer</span>
                <input
                  type="checkbox"
                  checked={config.showSkipButton}
                  onChange={(e) => updateConfig({ showSkipButton: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>

              {config.showSkipButton ? (
                <label className="block">
                  <span className="text-sm font-medium text-slate-800">Texte « Passer »</span>
                  <input
                    type="text"
                    value={config.skipButtonText}
                    onChange={(e) => updateConfig({ skipButtonText: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    placeholder={DEFAULT_REVIEW_CONFIG.skipButtonText}
                  />
                </label>
              ) : null}
            </div>
          </SettingsAccordion>

          <SettingsAccordion title="Logique" defaultOpen>
            <ElementLogicFields
              hideAlways={false}
              showAlwaysHide={false}
              hideMode={config.buttonHideMode}
              visibilityLogic={config.buttonVisibilityLogic}
              disableLogic={config.buttonDisableLogic}
              onPatch={(patch) =>
                updateConfig({
                  ...(patch.hideMode !== undefined ? { buttonHideMode: patch.hideMode } : {}),
                  ...(patch.visibilityLogic !== undefined
                    ? { buttonVisibilityLogic: patch.visibilityLogic }
                    : {}),
                  ...(patch.disableLogic !== undefined
                    ? { buttonDisableLogic: patch.disableLogic }
                    : {}),
                })
              }
            />
          </SettingsAccordion>
        </div>
      </aside>
    )
  }

  return (
    <aside
      data-review-settings-panel
      className="flex h-full w-80 shrink-0 flex-col border-l border-slate-200 bg-white"
    >
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <p className="text-sm font-semibold text-slate-900">Revoir</p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-700"
          aria-label="Fermer"
        >
          <X size={16} strokeWidth={2} />
        </button>
      </div>

      <div className="space-y-4 overflow-y-auto px-4 py-4">
        <SettingsAccordion title="Basique" defaultOpen>
          <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 px-3 py-2.5">
            <span className="text-sm text-slate-800">Afficher les boutons de modification</span>
            <input
              type="checkbox"
              checked={config.showEditButtons}
              onChange={(e) => updateConfig({ showEditButtons: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
          </label>
        </SettingsAccordion>

        <SettingsAccordion title="Champs à afficher" defaultOpen>
          <div className="space-y-2">
            <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 px-3 py-2.5">
              <span className="text-sm text-slate-800">Afficher les champs cachés</span>
              <input
                type="checkbox"
                checked={config.showHiddenFields}
                onChange={(e) => updateConfig({ showHiddenFields: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
            </label>

            <ul className="space-y-1 rounded-lg border border-slate-100 p-2">
              {schedulingPages.map((schedPage) => (
                <li key={`scheduling-${schedPage.id}`}>
                  <label className="flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-slate-600">
                    <input
                      type="checkbox"
                      checked
                      readOnly
                      disabled
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                      aria-label={schedulingPageReviewLabel(schedPage)}
                    />
                    <span className="truncate text-sm">
                      {schedulingPageReviewLabel(schedPage)}
                      <span className="ml-1 text-xs text-slate-400">(planification)</span>
                    </span>
                  </label>
                </li>
              ))}
              {formQuestions.length === 0 && schedulingPages.length === 0 ? (
                <li className="px-2 py-3 text-center text-xs text-slate-500">
                  Aucun champ sur les pages formulaire.
                </li>
              ) : (
                formQuestions.map((q) => (
                  <li key={q.id_question}>
                    <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 hover:bg-slate-50">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(q.id_question)}
                        onChange={(e) => toggleField(q.id_question, e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="truncate text-sm text-slate-800">
                        {questionLabel(q)}
                      </span>
                    </label>
                  </li>
                ))
              )}
            </ul>
          </div>
        </SettingsAccordion>

        <SettingsAccordion title="Logique" defaultOpen>
          <ElementLogicFields
            hideAlways={config.summaryHideAlways}
            hideMode={config.summaryHideMode}
            visibilityLogic={config.summaryVisibilityLogic}
            onPatch={(patch) =>
              updateConfig({
                ...(patch.hideAlways !== undefined ? { summaryHideAlways: patch.hideAlways } : {}),
                ...(patch.hideMode !== undefined ? { summaryHideMode: patch.hideMode } : {}),
                ...(patch.visibilityLogic !== undefined
                  ? { summaryVisibilityLogic: patch.visibilityLogic }
                  : {}),
              })
            }
          />
        </SettingsAccordion>
      </div>
    </aside>
  )
}
