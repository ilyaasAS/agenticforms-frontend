import {
  CALCULATION_TYPE_OPTIONS,
  createEmptyCalculationRule,
  type Calculation,
  type CalculationRule,
  type CalculationType,
} from './types'

type CalculationsPanelProps = {
  calculations: Calculation[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onCreate: () => void
  onChange: (calculation: Calculation) => void
  onDelete: (id: string) => void
}

export function CalculationsPanel({
  calculations,
  selectedId,
  onSelect,
  onCreate,
  onChange,
  onDelete,
}: CalculationsPanelProps) {
  const selected = calculations.find((item) => item.id === selectedId) ?? null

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
          <h3 className="text-sm font-semibold text-slate-900">All calculations</h3>
          <p className="mt-0.5 text-sm text-slate-500">
            Variables calculées à partir des réponses du formulaire.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreate}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          + New calculation
        </button>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {calculations.length === 0 ? (
          <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 text-center">
            <p className="text-sm font-semibold text-slate-800">No calculations yet</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Créez une variable (score, durée, texte dérivé…) puis ajoutez des règles
              conditionnelles.
            </p>
            <button
              type="button"
              onClick={onCreate}
              className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              + New calculation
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
                      {calc.type} · valeur initiale « {calc.initialValue || '—'} » ·{' '}
                      {calc.rules.length} règle{calc.rules.length > 1 ? 's' : ''}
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
            <h3 className="text-sm font-semibold text-slate-900">Edit calculation</h3>
            <p className="text-xs text-slate-500">Name, type, valeur initiale et règles</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          Supprimer
        </button>
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="mx-auto max-w-xl space-y-5">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Name
            </span>
            <input
              value={calculation.name}
              onChange={(event) => patch({ name: event.target.value })}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              placeholder="Score, Duration…"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Type
            </span>
            <select
              value={calculation.type}
              onChange={(event) =>
                patch({ type: event.target.value as CalculationType })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
            >
              {CALCULATION_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Initial value
            </span>
            <input
              value={calculation.initialValue}
              onChange={(event) => patch({ initialValue: event.target.value })}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              placeholder={calculation.type === 'number' ? '0' : ''}
            />
          </label>

          <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">Rules</h4>
                <p className="text-xs text-slate-500">
                  Appliquées dans l’ordre ; la première correspondance gagne.
                </p>
              </div>
              <button
                type="button"
                onClick={addRule}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                + New rule
              </button>
            </div>

            {calculation.rules.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
                Aucune règle — la valeur initiale sera utilisée.
              </p>
            ) : (
              <ul className="space-y-3">
                {calculation.rules.map((rule, index) => (
                  <li
                    key={rule.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <input
                        value={rule.label ?? `Rule ${index + 1}`}
                        onChange={(event) =>
                          updateRule(rule.id, { label: event.target.value })
                        }
                        className="flex-1 bg-transparent text-sm font-semibold text-slate-900 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeRule(rule.id)}
                        className="text-xs font-medium text-slate-400 hover:text-red-600"
                      >
                        Retirer
                      </button>
                    </div>
                    <label className="block">
                      <span className="mb-1 block text-xs text-slate-500">
                        Result value
                      </span>
                      <input
                        value={rule.resultValue}
                        onChange={(event) =>
                          updateRule(rule.id, { resultValue: event.target.value })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
                        placeholder="Valeur si la règle matche"
                      />
                    </label>
                    <p className="mt-2 text-[11px] text-slate-400">
                      Conditions avancées (si champ = …) — structure prête, éditeur à venir.
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
