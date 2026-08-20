import { useRef, useState } from 'react'
import { ChevronDown, ChevronsRight, GitFork } from 'lucide-react'
import { useFormEditor } from '../../dashboard/forms/FormEditorContext'
import { ConditionalLogicBuilder } from './ConditionalLogicBuilder'
import { LogicReferencePicker, type LogicReferenceSelection } from './LogicReferencePicker'
import {
  CALCULATION_OPERATION_OPTIONS,
  CALCULATION_TYPE_OPTIONS,
  DURATION_UNIT_OPTIONS,
  createEmptyCalculation,
  createEmptyCalculationRule,
  parseDurationRefKind,
  parseDurationUnit,
  type Calculation,
  type CalculationOperation,
  type CalculationRule,
  type CalculationType,
  type DurationUnit,
} from './types'
import {
  parseVisibilityLogic,
  visibilityLogicHasRules,
  type VisibilityGroup,
  type VisibilityRefKind,
} from '../../../forms/visibilityLogic'

type CalculationsPanelProps = {
  calculations: Calculation[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onCreate: (calculation: Calculation) => void
  onChange: (calculation: Calculation) => void
  onDelete: (id: string) => void
}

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
      className={`relative h-5 w-9 shrink-0 rounded-full transition ${
        checked ? 'bg-[#2563eb]' : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

function durationRefLabel(
  kind: VisibilityRefKind,
  refId: string,
  questions: { id_question: number; texte_question: string }[],
  calculations: Calculation[],
): string {
  if (!refId) return ''
  if (kind === 'field') {
    return questions.find((item) => String(item.id_question) === refId)?.texte_question?.trim() || ''
  }
  if (kind === 'url') return refId
  if (kind === 'calculation') {
    return calculations.find((item) => item.id === refId)?.name?.trim() || 'Calcul'
  }
  if (kind === 'datetime') {
    const labels: Record<string, string> = {
      today: "Aujourd'hui",
      yesterday: 'Hier',
      tomorrow: 'Demain',
      n7: 'Dans 7 jours',
      n30: 'Dans 30 jours',
      now: 'Heure actuelle',
    }
    return labels[refId] ?? refId
  }
  if (kind === 'contact') {
    const labels: Record<string, string> = {
      name: 'Nom',
      email: 'E-mail',
      phone: 'Téléphone',
      company: 'Entreprise',
    }
    return labels[refId] ?? refId
  }
  return refId
}

function calcSummary(calc: Calculation, questions: { id_question: number; texte_question: string }[], calculations: Calculation[]): string {
  if (calc.type === 'duration') {
    const start =
      durationRefLabel(
        parseDurationRefKind(calc.startRefKind),
        calc.startFieldId ?? '',
        questions,
        calculations,
      ) || 'Début'
    const end =
      durationRefLabel(
        parseDurationRefKind(calc.endRefKind),
        calc.endFieldId ?? '',
        questions,
        calculations,
      ) || 'Fin'
    const unit =
      DURATION_UNIT_OPTIONS.find((item) => item.value === parseDurationUnit(calc.units))?.label ?? 'Jours'
    return `durée · ${start} → ${end} · ${unit}`
  }
  return `${calc.type} · valeur initiale « ${calc.initialValue || '—'} » · ${calc.rules.length} règle${
    calc.rules.length > 1 ? 's' : ''
  }`
}

function NewCalculationWizard({
  onBack,
  onCreate,
}: {
  onBack: () => void
  onCreate: (calculation: Calculation) => void
}) {
  const [name, setName] = useState('')
  const [type, setType] = useState<CalculationType>('text')

  function handleCreate() {
    const created = createEmptyCalculation(type)
    created.name = name.trim() || 'Nouveau calcul'
    if (type === 'number' && !created.initialValue) created.initialValue = '0'
    onCreate(created)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
        >
          ← Retour
        </button>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Nouveau calcul</h3>
          <p className="text-xs text-slate-500">Nommez votre calcul et choisissez son type</p>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-6">
        <div className="mx-auto max-w-2xl space-y-5">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Nom
            </span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              placeholder="ex. prix, score, duree…"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Type
            </span>
            <select
              value={type}
              onChange={(event) => setType(event.target.value as CalculationType)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
            >
              {CALCULATION_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleCreate}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Créer le calcul
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function CalculationsPanel({
  calculations,
  selectedId,
  onSelect,
  onCreate,
  onChange,
  onDelete,
}: CalculationsPanelProps) {
  const { questions } = useFormEditor()
  const [isCreating, setIsCreating] = useState(false)
  const selected = calculations.find((item) => item.id === selectedId) ?? null

  if (isCreating && !selected) {
    return (
      <NewCalculationWizard
        onBack={() => setIsCreating(false)}
        onCreate={(calculation) => {
          setIsCreating(false)
          onCreate(calculation)
        }}
      />
    )
  }

  if (selected) {
    return (
      <CalculationEditor
        calculation={selected}
        onBack={() => onSelect(null)}
        onChange={onChange}
        onDelete={() => {
          onDelete(selected.id)
          onSelect(null)
        }}
      />
    )
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Tous les calculs</h3>
          <p className="mt-0.5 text-sm text-slate-500">
            Variables calculées à partir des réponses du formulaire.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreating(true)}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          + Nouveau calcul
        </button>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {calculations.length === 0 ? (
          <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 text-center">
            <p className="text-sm font-semibold text-slate-800">Aucun calcul pour le moment</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Calculez des prix, des scores de quiz, ou n’importe quelle variable dynamique.
            </p>
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              + Ajouter un calcul
            </button>
          </div>
        ) : (
          <ul className="mx-auto max-w-2xl space-y-2">
            {calculations.map((calc) => (
              <li key={calc.id}>
                <button
                  type="button"
                  onClick={() => onSelect(calc.id)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <span>
                    <span className="block text-sm font-semibold text-slate-900">{calc.name}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {calcSummary(calc, questions, calculations)}
                    </span>
                  </span>
                  <span className="text-slate-300">›</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function CalculationEditor({
  calculation,
  onBack,
  onChange,
  onDelete,
}: {
  calculation: Calculation
  onBack: () => void
  onChange: (calculation: Calculation) => void
  onDelete: () => void
}) {
  function patch(partial: Partial<Calculation>) {
    onChange({ ...calculation, ...partial })
  }

  function updateRule(ruleId: string, partial: Partial<CalculationRule>) {
    patch({
      rules: calculation.rules.map((rule) =>
        rule.id === ruleId ? { ...rule, ...partial } : rule,
      ),
    })
  }

  function addRule() {
    patch({ rules: [...calculation.rules, createEmptyCalculationRule()] })
  }

  function removeRule(ruleId: string) {
    patch({ rules: calculation.rules.filter((rule) => rule.id !== ruleId) })
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
          >
            ←
          </button>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Calculer : @{calculation.name || 'calcul'}
            </h3>
            <p className="text-xs text-slate-500">
              {calculation.type === 'duration'
                ? 'Indiquez une date ou une heure de début et de fin, puis mesurez la durée entre elles.'
                : 'Indiquez une valeur initiale, puis des règles qui la modifient.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
            {calculation.type}
          </span>
          <button
            type="button"
            onClick={onDelete}
            className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            Supprimer
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="mx-auto max-w-2xl space-y-5">
          {calculation.type !== 'duration' ? (
            <>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Nom
                </span>
                <input
                  value={calculation.name}
                  onChange={(event) => patch({ name: event.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
                  placeholder="ex. prix, score…"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Type
                </span>
                <select
                  value={calculation.type}
                  onChange={(event) => {
                    const nextType = event.target.value as CalculationType
                    patch({
                      type: nextType,
                      units:
                        nextType === 'duration'
                          ? parseDurationUnit(calculation.units)
                          : calculation.units,
                      initialValue:
                        nextType === 'number' && !calculation.initialValue.trim()
                          ? '0'
                          : calculation.initialValue,
                    })
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
                >
                  {CALCULATION_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : (
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">
                Nom
              </span>
              <input
                value={calculation.name}
                onChange={(event) => patch({ name: event.target.value })}
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
                placeholder="ex. duree"
              />
            </label>
          )}

          {calculation.type === 'duration' ? (
            <DurationFields calculation={calculation} onChange={patch} />
          ) : (
            <>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Valeur initiale
            </span>
            <input
              value={calculation.initialValue}
              onChange={(event) => patch({ initialValue: event.target.value })}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              placeholder={calculation.type === 'number' ? '0' : 'Client Standard'}
            />
          </label>

          <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">Règles</h4>
                <p className="text-xs text-slate-500">
                  Appliquées dans l’ordre. Chaque règle vraie met à jour la valeur.
                </p>
              </div>
              <button
                type="button"
                onClick={addRule}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                + Nouvelle règle
              </button>
            </div>

            {calculation.rules.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
                Aucune règle — la valeur initiale sera utilisée.
              </p>
            ) : (
              <ul className="space-y-3">
                {calculation.rules.map((rule, index) => (
                  <CalculationRuleCard
                    key={rule.id}
                    rule={rule}
                    index={index}
                    calculationType={calculation.type}
                    onChange={(partial) => updateRule(rule.id, partial)}
                    onRemove={() => removeRule(rule.id)}
                  />
                ))}
              </ul>
            )}
          </section>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function DurationRefSelect({
  label,
  valueId,
  valueKind,
  onChange,
}: {
  label: string
  valueId: string
  valueKind?: VisibilityRefKind
  onChange: (kind: VisibilityRefKind, id: string) => void
}) {
  const { questions, form } = useFormEditor()
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const kind = parseDurationRefKind(valueKind)
  const selectedLabel = durationRefLabel(kind, valueId, questions, form.calculations)

  function handleSelect(item: LogicReferenceSelection) {
    onChange(item.kind, item.id)
  }

  return (
    <div className="block min-w-0 flex-1">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label} <span className="text-red-500">*</span>
      </span>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-4 py-2.5 text-left text-sm outline-none ${
          open ? 'border-[#2563eb] ring-2 ring-[#2563eb]/20' : 'border-slate-200'
        }`}
      >
        <span className={`truncate ${selectedLabel ? 'text-slate-800' : 'text-slate-400'}`}>
          {selectedLabel || 'Sélectionner une date ou une heure'}
        </span>
        <ChevronDown size={16} className="shrink-0 text-slate-400" aria-hidden />
      </button>
      <LogicReferencePicker
        open={open}
        onClose={() => setOpen(false)}
        onSelect={handleSelect}
        questions={questions}
        pages={form.pages}
        calculations={form.calculations}
        anchorRef={buttonRef}
      />
    </div>
  )
}

function DurationFields({
  calculation,
  onChange,
}: {
  calculation: Calculation
  onChange: (partial: Partial<Calculation>) => void
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <DurationRefSelect
          label="Début"
          valueId={calculation.startFieldId ?? ''}
          valueKind={calculation.startRefKind}
          onChange={(kind, id) => onChange({ startRefKind: kind, startFieldId: id })}
        />

        <div className="hidden pb-3 text-slate-400 sm:block" aria-hidden>
          <ChevronsRight size={20} />
        </div>

        <DurationRefSelect
          label="Fin"
          valueId={calculation.endFieldId ?? ''}
          valueKind={calculation.endRefKind}
          onChange={(kind, id) => onChange({ endRefKind: kind, endFieldId: id })}
        />
      </div>

      <label className="block max-w-xs">
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">
          Unités
        </span>
        <select
          value={parseDurationUnit(calculation.units)}
          onChange={(event) => onChange({ units: event.target.value as DurationUnit })}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
        >
          {DURATION_UNIT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

function CalculationRuleCard({
  rule,
  index,
  calculationType,
  onChange,
  onRemove,
}: {
  rule: CalculationRule
  index: number
  calculationType: CalculationType
  onChange: (partial: Partial<CalculationRule>) => void
  onRemove: () => void
}) {
  const { questions, form } = useFormEditor()
  const [builderOpen, setBuilderOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const logic = parseVisibilityLogic(rule.logic) ?? rule.logic ?? null
  const hasRules = visibilityLogicHasRules(logic)
  const operations = CALCULATION_OPERATION_OPTIONS.filter(
    (option) => !option.types || option.types.includes(calculationType),
  )

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <input
          value={rule.label ?? `Règle ${index + 1}`}
          onChange={(event) => onChange({ label: event.target.value })}
          className="flex-1 bg-transparent text-sm font-semibold text-slate-900 outline-none"
        />
        <button
          type="button"
          onClick={onRemove}
          className="text-xs font-medium text-slate-400 hover:text-red-600"
        >
          Retirer
        </button>
      </div>

      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Quand c’est vrai
        </p>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Toujours</span>
          <ToggleSwitch
            checked={rule.always === true}
            onChange={(always) => onChange({ always })}
            label="Toujours"
          />
        </div>
      </div>

      {rule.always ? (
        <p className="mb-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
          Cette règle s’applique toujours.
        </p>
      ) : (
        <>
          <button
            ref={buttonRef}
            type="button"
            onClick={() => setBuilderOpen(true)}
            className="mb-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
          >
            <GitFork size={16} className="text-[#2563eb]" />
            {hasRules ? 'Modifier la logique conditionnelle' : 'Définir la logique conditionnelle'}
          </button>
          <ConditionalLogicBuilder
            open={builderOpen}
            onClose={() => setBuilderOpen(false)}
            logic={logic}
            onChange={(next: VisibilityGroup | null) => onChange({ logic: next })}
            questions={questions}
            pages={form.pages}
            calculations={form.calculations}
            anchorRef={buttonRef}
          />
        </>
      )}

      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
        Faire ceci
      </p>
      <div className="flex flex-wrap gap-2">
        <select
          value={rule.operation ?? 'assign'}
          onChange={(event) =>
            onChange({ operation: event.target.value as CalculationOperation })
          }
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
        >
          {operations.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <input
          value={rule.resultValue}
          onChange={(event) => onChange({ resultValue: event.target.value })}
          className="min-w-[160px] flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
          placeholder="ex. Client VIP"
        />
      </div>
    </li>
  )
}
