import type { LogicCondition, LogicOperator, LogicRule } from '../logic/types'
import { LOGIC_OPERATOR_OPTIONS, createEmptyLogicRule, createLogicId } from '../logic/types'
import type { FormPage, FormQuestion } from '../../dashboard/forms/formData'

type PageLogicViewProps = {
  pages: FormPage[]
  questions: FormQuestion[]
  logicRules: LogicRule[]
  onChangeRules: (rules: LogicRule[]) => void
}

function pageLabel(page: FormPage) {
  return page.title || page.type
}

function questionsForPage(page: FormPage, questions: FormQuestion[]): FormQuestion[] {
  if (page.questions.length > 0) return page.questions
  if (
    page.type === 'form' ||
    page.type === 'review' ||
    page.type === 'payment' ||
    page.type === 'login'
  ) {
    return questions
  }
  return []
}

export function PageLogicView({
  pages,
  questions,
  logicRules,
  onChangeRules,
}: PageLogicViewProps) {
  function addBranch(sourcePageId: string, targetPageId: string) {
    onChangeRules([...logicRules, createEmptyLogicRule(sourcePageId, targetPageId)])
  }

  function updateRule(ruleId: string, patch: Partial<LogicRule>) {
    onChangeRules(logicRules.map((rule) => (rule.id === ruleId ? { ...rule, ...patch } : rule)))
  }

  function updateCondition(ruleId: string, index: number, patch: Partial<LogicCondition>) {
    onChangeRules(
      logicRules.map((rule) => {
        if (rule.id !== ruleId) return rule
        const conditions = rule.conditions.map((condition, i) =>
          i === index ? { ...condition, ...patch } : condition,
        )
        return { ...rule, conditions }
      }),
    )
  }

  function addCondition(ruleId: string) {
    onChangeRules(
      logicRules.map((rule) =>
        rule.id === ruleId
          ? {
              ...rule,
              conditions: [
                ...rule.conditions,
                { fieldId: '', operator: 'is_not_empty' as LogicOperator, value: '' },
              ],
            }
          : rule,
      ),
    )
  }

  function removeRule(ruleId: string) {
    onChangeRules(logicRules.filter((rule) => rule.id !== ruleId))
  }

  const allQuestions = pages.flatMap((page) => {
    const qs = questionsForPage(page, questions)
    return qs.length ? qs : []
  })
  const uniqueQuestions = Array.from(
    new Map(allQuestions.map((q) => [q.id_question, q])).values(),
  )

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-100 px-6 py-4">
        <h3 className="text-sm font-semibold text-slate-900">Page logic</h3>
        <p className="mt-0.5 text-sm text-slate-500">
          Définissez des conditions sur les champs réels pour brancher vers une autre page.
        </p>
      </div>

      <div className="flex-1 space-y-6 overflow-auto bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] bg-[size:18px_18px] p-6">
        <div className="flex min-w-min items-stretch gap-2 overflow-x-auto pb-2">
          {pages.map((page, index) => {
            const nextPage = pages[index + 1]
            const qs = questionsForPage(page, questions)
            return (
              <div key={page.id} className="flex items-center gap-2">
                <article className="w-[200px] rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    {page.type}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{pageLabel(page)}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {qs.length} champ{qs.length > 1 ? 's' : ''}
                  </p>
                </article>
                {nextPage ? (
                  <div className="flex w-14 flex-col items-center gap-1">
                    <div className="h-px w-full bg-slate-300" />
                    <button
                      type="button"
                      onClick={() => addBranch(page.id, nextPage.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-slate-300 bg-white text-sm font-semibold text-slate-500 hover:border-[#2563eb] hover:text-[#2563eb]"
                      title="Ajouter une règle conditionnelle"
                    >
                      +
                    </button>
                    <div className="h-px w-full bg-slate-300" />
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>

        <section className="mx-auto max-w-3xl space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-900">
              Règles ({logicRules.length})
            </h4>
            {pages.length >= 2 ? (
              <button
                type="button"
                onClick={() =>
                  addBranch(pages[0].id, pages[pages.length - 1]?.id ?? pages[0].id)
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                + New rule
              </button>
            ) : null}
          </div>

          {logicRules.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
              Aucune règle — le parcours suit l’ordre des pages.
            </p>
          ) : (
            logicRules.map((rule) => (
              <article
                key={rule.id || createLogicId('logic')}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase text-slate-400">Si</span>
                  <select
                    value={rule.sourcePageId}
                    onChange={(event) =>
                      updateRule(rule.id, { sourcePageId: event.target.value })
                    }
                    className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                  >
                    {pages.map((page) => (
                      <option key={page.id} value={page.id}>
                        {pageLabel(page)}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs font-semibold uppercase text-slate-400">→ aller à</span>
                  <select
                    value={rule.targetPageId}
                    onChange={(event) =>
                      updateRule(rule.id, { targetPageId: event.target.value })
                    }
                    className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                  >
                    {pages.map((page) => (
                      <option key={page.id} value={page.id}>
                        {pageLabel(page)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeRule(rule.id)}
                    className="ml-auto text-xs font-medium text-red-600 hover:underline"
                  >
                    Supprimer
                  </button>
                </div>

                <div className="space-y-2">
                  {rule.conditions.map((condition, index) => (
                    <div
                      key={`${rule.id}-c-${index}`}
                      className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-3"
                    >
                      <select
                        value={condition.fieldId}
                        onChange={(event) =>
                          updateCondition(rule.id, index, { fieldId: event.target.value })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
                      >
                        <option value="">Choisir un champ…</option>
                        {uniqueQuestions.map((q) => (
                          <option key={q.id_question} value={String(q.id_question)}>
                            {q.texte_question}
                          </option>
                        ))}
                      </select>
                      <select
                        value={condition.operator}
                        onChange={(event) =>
                          updateCondition(rule.id, index, {
                            operator: event.target.value as LogicOperator,
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
                      >
                        {LOGIC_OPERATOR_OPTIONS.map((op) => (
                          <option key={op.value} value={op.value}>
                            {op.label}
                          </option>
                        ))}
                      </select>
                      <input
                        value={condition.value}
                        disabled={
                          condition.operator === 'is_empty' ||
                          condition.operator === 'is_not_empty'
                        }
                        onChange={(event) =>
                          updateCondition(rule.id, index, { value: event.target.value })
                        }
                        placeholder="Valeur"
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm disabled:bg-slate-100"
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addCondition(rule.id)}
                    className="text-xs font-medium text-[#2563eb] hover:underline"
                  >
                    + Add condition
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      </div>
    </div>
  )
}
