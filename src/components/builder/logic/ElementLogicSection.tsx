import { useRef, useState } from 'react'
import { CircleHelp, GitFork } from 'lucide-react'
import { useFormEditor } from '../../dashboard/forms/FormEditorContext'
import { ConditionalLogicBuilder } from './ConditionalLogicBuilder'
import {
  parseVisibilityLogic,
  visibilityLogicHasRules,
  type HideMode,
  type VisibilityGroup,
} from '../../../forms/visibilityLogic'

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        checked ? 'bg-[#2563eb]' : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

export type ElementLogicPatch = {
  hideAlways?: boolean
  hideMode?: HideMode
  visibilityLogic?: VisibilityGroup | null
  disableLogic?: VisibilityGroup | null
}

type ElementLogicFieldsProps = {
  hideAlways: boolean
  hideMode: HideMode
  visibilityLogic: VisibilityGroup | null | undefined
  onPatch: (patch: ElementLogicPatch) => void
  excludeFieldId?: number | null
  hideAlwaysNote?: string
  alwaysHideLabel?: string
  conditionalLabel?: string
  /** Affiche le toggle « Se cacher toujours » (défaut : true). */
  showAlwaysHide?: boolean
  /**
   * Logique de désactivation (boutons).
   * Si fourni (même null), la section « Désactivé » est affichée.
   */
  disableLogic?: VisibilityGroup | null
  disableLabel?: string
  disableBuilderTitle?: string
}

export function ElementLogicFields({
  hideAlways,
  hideMode,
  visibilityLogic,
  onPatch,
  excludeFieldId = null,
  hideAlwaysNote,
  alwaysHideLabel = 'Se cacher toujours',
  conditionalLabel = 'Masquer conditionnellement',
  showAlwaysHide = true,
  disableLogic,
  disableLabel = 'Désactivé',
  disableBuilderTitle = 'Désactivez ce bouton lorsque',
}: ElementLogicFieldsProps) {
  const { questions, form } = useFormEditor()
  const [builderOpen, setBuilderOpen] = useState(false)
  const [disableBuilderOpen, setDisableBuilderOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const disableButtonRef = useRef<HTMLButtonElement | null>(null)
  const logic = parseVisibilityLogic(visibilityLogic) ?? visibilityLogic ?? null
  const hasRules = visibilityLogicHasRules(logic)
  const parsedDisable = parseVisibilityLogic(disableLogic) ?? disableLogic ?? null
  const hasDisableRules = visibilityLogicHasRules(parsedDisable)
  const showDisable = disableLogic !== undefined
  const mode: HideMode = hideMode === 'hide_when' ? 'hide_when' : 'show_when'

  return (
    <div className="space-y-4">
      {showDisable ? (
        <div>
          <p className="mb-2 text-sm font-medium text-slate-800">{disableLabel}</p>
          <button
            ref={disableButtonRef}
            type="button"
            onClick={() => {
              setBuilderOpen(false)
              setDisableBuilderOpen((current) => !current)
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-[#2563eb] hover:bg-slate-50"
          >
            <GitFork size={16} strokeWidth={2} aria-hidden />
            {hasDisableRules
              ? 'Modifier la logique conditionnelle'
              : 'Définir la logique conditionnelle'}
          </button>
          <ConditionalLogicBuilder
            open={disableBuilderOpen}
            onClose={() => setDisableBuilderOpen(false)}
            logic={parsedDisable}
            onChange={(next) => onPatch({ disableLogic: next })}
            questions={questions}
            pages={form.pages}
            calculations={form.calculations}
            excludeFieldId={excludeFieldId}
            anchorRef={disableButtonRef}
            title={disableBuilderTitle}
          />
        </div>
      ) : null}

      {showAlwaysHide ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-800">{alwaysHideLabel}</p>
            <ToggleSwitch
              label={alwaysHideLabel}
              checked={hideAlways}
              onChange={(checked) => onPatch({ hideAlways: checked })}
            />
          </div>
          {hideAlways && hideAlwaysNote ? (
            <p className="text-xs text-slate-500">{hideAlwaysNote}</p>
          ) : null}
        </>
      ) : null}

      <div>
        <div className="mb-2 flex items-center gap-1.5">
          <p className="text-sm font-medium text-slate-800">{conditionalLabel}</p>
          <span
            className="inline-flex text-slate-400"
            title="Affiche ou masque cet élément selon d’autres réponses, des paramètres URL (UTM) ou la date."
          >
            <CircleHelp size={14} strokeWidth={2} aria-hidden />
          </span>
        </div>
        <div className="flex gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            aria-pressed={mode === 'show_when'}
            onClick={() => onPatch({ hideMode: 'show_when' })}
            className={`flex-1 rounded-md px-2 py-2 text-xs font-semibold transition ${
              mode === 'show_when'
                ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Afficher quand
          </button>
          <button
            type="button"
            aria-pressed={mode === 'hide_when'}
            onClick={() => onPatch({ hideMode: 'hide_when' })}
            className={`flex-1 rounded-md px-2 py-2 text-xs font-semibold transition ${
              mode === 'hide_when'
                ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Cacher quand
          </button>
        </div>
      </div>

      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          setDisableBuilderOpen(false)
          setBuilderOpen((current) => !current)
        }}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-[#2563eb] hover:bg-slate-50"
      >
        <GitFork size={16} strokeWidth={2} aria-hidden />
        {hasRules ? 'Modifier la logique conditionnelle' : 'Définir la logique conditionnelle'}
      </button>

      <ConditionalLogicBuilder
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        logic={logic}
        onChange={(next) => onPatch({ visibilityLogic: next })}
        questions={questions}
        pages={form.pages}
        calculations={form.calculations}
        excludeFieldId={excludeFieldId}
        anchorRef={buttonRef}
      />
    </div>
  )
}
