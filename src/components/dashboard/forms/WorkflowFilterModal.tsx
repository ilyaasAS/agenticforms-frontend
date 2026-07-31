import { useMemo, useState } from 'react'

type WorkflowFilterModalProps = {
  onClose: () => void
  onDone: () => void
}

type LogicOp = 'and' | 'or'

type Condition = {
  id: string
  field: string
  operator: string
  value: string
}

type ConditionGroup = {
  id: string
  logic: LogicOp
  conditions: Condition[]
}

const fieldOptions = [
  { id: '', label: 'Sélectionner...' },
  { id: 'email', label: 'Email' },
  { id: 'name', label: 'Nom' },
  { id: 'answer', label: 'Réponse' },
  { id: 'score', label: 'Score' },
  { id: 'submission_id', label: 'ID de soumission' },
]

const operatorOptions = [
  { id: '', label: 'Sélectionner...' },
  { id: 'eq', label: 'est égal à' },
  { id: 'neq', label: 'est différent de' },
  { id: 'contains', label: 'contient' },
  { id: 'not_contains', label: 'ne contient pas' },
  { id: 'is_set', label: 'est renseigné' },
  { id: 'is_empty', label: 'est vide' },
  { id: 'gt', label: 'est supérieur à' },
  { id: 'lt', label: 'est inférieur à' },
]

function createCondition(): Condition {
  return {
    id: String(Date.now() + Math.random()),
    field: '',
    operator: '',
    value: '',
  }
}

function createGroup(): ConditionGroup {
  return {
    id: String(Date.now() + Math.random()),
    logic: 'and',
    conditions: [createCondition()],
  }
}

function HelpDot() {
  return (
    <span
      className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-slate-300 text-[10px] text-slate-400"
      title="Aide"
    >
      ?
    </span>
  )
}

function ConditionRow({
  condition,
  onChange,
  onRemove,
}: {
  condition: Condition
  onChange: (patch: Partial<Condition>) => void
  onRemove: () => void
}) {
  const hideValue = condition.operator === 'is_set' || condition.operator === 'is_empty'

  return (
    <div className="flex items-center gap-2">
      <select
        value={condition.field}
        onChange={(event) => onChange({ field: event.target.value })}
        className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
      >
        {fieldOptions.map((option) => (
          <option key={option.id || 'empty-field'} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <select
        value={condition.operator}
        onChange={(event) => onChange({ operator: event.target.value })}
        className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
      >
        {operatorOptions.map((option) => (
          <option key={option.id || 'empty-op'} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      {!hideValue ? (
        <input
          value={condition.value}
          onChange={(event) => onChange({ value: event.target.value })}
          placeholder="valeur"
          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
        />
      ) : (
        <div className="min-w-0 flex-1" />
      )}
      <button
        type="button"
        onClick={onRemove}
        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-500"
        aria-label="Supprimer la condition"
      >
        🗑
      </button>
    </div>
  )
}

export function WorkflowFilterModal({ onClose, onDone }: WorkflowFilterModalProps) {
  const [editing, setEditing] = useState(false)
  const [rootLogic, setRootLogic] = useState<LogicOp>('and')
  const [conditions, setConditions] = useState<Condition[]>([])
  const [groups, setGroups] = useState<ConditionGroup[]>([])

  const hasLogic = conditions.length > 0 || groups.length > 0

  const canDone = useMemo(() => {
    if (!hasLogic) return false
    const flatOk = conditions.every(
      (item) =>
        item.field &&
        item.operator &&
        (item.operator === 'is_set' || item.operator === 'is_empty' || item.value.trim()),
    )
    const groupsOk = groups.every((group) =>
      group.conditions.every(
        (item) =>
          item.field &&
          item.operator &&
          (item.operator === 'is_set' || item.operator === 'is_empty' || item.value.trim()),
      ),
    )
    return flatOk && groupsOk
  }, [conditions, groups, hasLogic])

  function addCondition() {
    setEditing(true)
    setConditions((current) => [...current, createCondition()])
  }

  function addGroup() {
    setEditing(true)
    setGroups((current) => [...current, createGroup()])
  }

  function updateCondition(id: string, patch: Partial<Condition>) {
    setConditions((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    )
  }

  function removeCondition(id: string) {
    setConditions((current) => current.filter((item) => item.id !== id))
  }

  function updateGroupCondition(groupId: string, conditionId: string, patch: Partial<Condition>) {
    setGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              conditions: group.conditions.map((item) =>
                item.id === conditionId ? { ...item, ...patch } : item,
              ),
            }
          : group,
      ),
    )
  }

  function removeGroupCondition(groupId: string, conditionId: string) {
    setGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              conditions: group.conditions.filter((item) => item.id !== conditionId),
            }
          : group,
      ),
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between px-5 pt-5">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              Filtre <span className="text-rose-500">*</span>
            </h2>
            <HelpDot />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {!editing && !hasLogic ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="flex w-full items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-left text-sm text-slate-400 hover:border-slate-300"
              >
                <span className="text-slate-500">⛓</span>
                Définir une logique conditionnelle
              </button>

              <div className="absolute left-0 right-0 top-full z-10 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                <p className="px-4 py-6 text-center text-sm text-slate-500">
                  Aucune condition spécifiée pour le moment
                </p>
                <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={addCondition}
                      className="text-sm font-semibold text-[#2563eb] hover:underline"
                    >
                      + Ajouter une condition
                    </button>
                    <button
                      type="button"
                      onClick={addGroup}
                      className="text-sm font-semibold text-[#2563eb] hover:underline"
                    >
                      + Ajouter un groupe de conditions
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={onDone}
                    className="rounded-xl bg-slate-300 px-4 py-2 text-sm font-semibold text-white"
                    disabled
                  >
                    Fait
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="flex w-full items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                <span className="text-slate-500">⛓</span>
                Modifier la logique conditionnelle
              </button>

              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex gap-3">
                  {(conditions.length > 1 || groups.length > 0) && conditions.length > 0 ? (
                    <select
                      value={rootLogic}
                      onChange={(event) => setRootLogic(event.target.value as LogicOp)}
                      className="h-10 shrink-0 self-start rounded-lg border border-slate-200 px-2 text-sm font-medium"
                    >
                      <option value="and">et</option>
                      <option value="or">ou</option>
                    </select>
                  ) : null}

                  <div className="min-w-0 flex-1 space-y-3">
                    {conditions.map((condition) => (
                      <ConditionRow
                        key={condition.id}
                        condition={condition}
                        onChange={(patch) => updateCondition(condition.id, patch)}
                        onRemove={() => removeCondition(condition.id)}
                      />
                    ))}

                    {groups.map((group) => (
                      <div
                        key={group.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                      >
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-slate-700">
                            {group.logic === 'and'
                              ? 'Toutes les conditions suivantes sont vraies'
                              : 'Au moins une des conditions suivantes est vraie'}
                          </p>
                          <div className="flex items-center gap-2">
                            <select
                              value={group.logic}
                              onChange={(event) =>
                                setGroups((current) =>
                                  current.map((item) =>
                                    item.id === group.id
                                      ? { ...item, logic: event.target.value as LogicOp }
                                      : item,
                                  ),
                                )
                              }
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                            >
                              <option value="and">et</option>
                              <option value="or">ou</option>
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                setGroups((current) =>
                                  current.filter((item) => item.id !== group.id),
                                )
                              }
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-rose-500"
                              aria-label="Supprimer le groupe"
                            >
                              🗑
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {group.conditions.map((condition) => (
                            <ConditionRow
                              key={condition.id}
                              condition={condition}
                              onChange={(patch) =>
                                updateGroupCondition(group.id, condition.id, patch)
                              }
                              onRemove={() => removeGroupCondition(group.id, condition.id)}
                            />
                          ))}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-dashed border-slate-200 pt-3 text-sm">
                          <span className="text-slate-400">
                            Appuyez sur + pour ajouter des conditions au groupe.
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setGroups((current) =>
                                current.map((item) =>
                                  item.id === group.id
                                    ? {
                                        ...item,
                                        conditions: [...item.conditions, createCondition()],
                                      }
                                    : item,
                                ),
                              )
                            }
                            className="font-semibold text-[#2563eb] hover:underline"
                          >
                            + Condition
                          </button>
                          <button
                            type="button"
                            onClick={addGroup}
                            className="font-semibold text-[#2563eb] hover:underline"
                          >
                            + Groupe
                          </button>
                        </div>
                      </div>
                    ))}

                    {!hasLogic ? (
                      <p className="py-6 text-center text-sm text-slate-500">
                        Aucune condition spécifiée pour le moment
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={addCondition}
              className="text-sm font-semibold text-[#2563eb] hover:underline"
            >
              + Ajouter une condition
            </button>
            <button
              type="button"
              onClick={addGroup}
              className="text-sm font-semibold text-[#2563eb] hover:underline"
            >
              + Ajouter un groupe de conditions
            </button>
          </div>
          <button
            type="button"
            disabled={!canDone}
            onClick={onDone}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${
              canDone ? 'bg-slate-800 hover:bg-slate-900' : 'cursor-not-allowed bg-slate-300'
            }`}
          >
            Fait
          </button>
        </div>
      </div>
    </div>
  )
}
