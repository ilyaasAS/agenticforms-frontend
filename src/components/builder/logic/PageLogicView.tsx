import { useMemo, useRef, useState } from 'react'
import { ChevronRight, GitFork, Plus, Trash2 } from 'lucide-react'
import type { LogicRule } from '../logic/types'
import { createEmptyLogicRule } from '../logic/types'
import type { FormPage, FormQuestion } from '../../dashboard/forms/formData'
import { pageNavLabel } from '../../dashboard/forms/formData'
import { PageTypeGlyph } from '../pages/pageTypeIcons'
import { ConditionalLogicBuilder } from './ConditionalLogicBuilder'
import {
  countVisibilityNodes,
  visibilityLogicHasRules,
  type VisibilityGroup,
  type VisibilityRefKind,
} from '../../../forms/visibilityLogic'
import { useFormEditor } from '../../dashboard/forms/FormEditorContext'

type PageLogicViewProps = {
  pages: FormPage[]
  questions: FormQuestion[]
  logicRules: LogicRule[]
  onChangeRules: (rules: LogicRule[]) => void
}

const COVER_REF_KINDS: VisibilityRefKind[] = ['url', 'contact', 'datetime', 'calculation']

function label(page: FormPage) {
  return pageNavLabel(page)
}

function nextInOrder(pages: FormPage[], sourcePageId: string): string | null {
  const i = pages.findIndex((p) => p.id === sourcePageId)
  if (i < 0 || i >= pages.length - 1) return null
  return pages[i + 1]?.id ?? null
}

function branchSummary(rule: LogicRule): string {
  if (!rule.logic || !visibilityLogicHasRules(rule.logic)) return 'Condition à définir'
  const n = countVisibilityNodes(rule.logic)
  return n === 1 ? '1 condition' : `${n} conditions`
}

export function PageLogicView({
  pages,
  questions,
  logicRules,
  onChangeRules,
}: PageLogicViewProps) {
  const { form } = useFormEditor()
  const branchable = useMemo(() => pages.filter((p) => p.type !== 'ending'), [pages])
  const [activePageId, setActivePageId] = useState<string | null>(
    () => branchable[0]?.id ?? pages[0]?.id ?? null,
  )
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null)
  const conditionBtnRef = useRef<HTMLButtonElement | null>(null)

  const activePage = pages.find((p) => p.id === activePageId) ?? branchable[0] ?? null
  const sourceId = activePage?.id ?? null

  const defaultRule = sourceId
    ? logicRules.find((r) => r.sourcePageId === sourceId && r.isDefault)
    : undefined
  const conditionalRules = sourceId
    ? logicRules.filter((r) => r.sourcePageId === sourceId && !r.isDefault)
    : []
  const defaultTargetId =
    defaultRule?.targetPageId ?? (sourceId ? nextInOrder(pages, sourceId) : null) ?? ''

  const editingRule = editingRuleId
    ? logicRules.find((r) => r.id === editingRuleId) ?? null
    : null

  function setRules(next: LogicRule[]) {
    onChangeRules(next)
  }

  function setDefaultTarget(targetPageId: string) {
    if (!sourceId || !targetPageId) return
    if (defaultRule) {
      setRules(
        logicRules.map((r) =>
          r.id === defaultRule.id ? { ...r, targetPageId, isDefault: true } : r,
        ),
      )
      return
    }
    setRules([...logicRules, createEmptyLogicRule(sourceId, targetPageId, { isDefault: true })])
  }

  function addBranch() {
    if (!sourceId) return
    const target =
      pages.find((p) => p.type === 'ending')?.id ??
      nextInOrder(pages, sourceId) ??
      pages.find((p) => p.id !== sourceId)?.id
    if (!target) return
    const created = createEmptyLogicRule(sourceId, target)
    setRules([...logicRules, created])
    setEditingRuleId(created.id)
  }

  function updateRule(ruleId: string, patch: Partial<LogicRule>) {
    setRules(logicRules.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)))
  }

  function removeRule(ruleId: string) {
    setRules(logicRules.filter((r) => r.id !== ruleId))
    if (editingRuleId === ruleId) setEditingRuleId(null)
  }

  const targets = pages.filter((p) => p.id !== sourceId)

  if (pages.length === 0) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-50 p-8 text-sm text-slate-500">
        Ajoutez des pages à votre formulaire pour définir la logique.
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#f7f8fa]">
      {/* Parcours visuel simple */}
      <div className="shrink-0 border-b border-slate-200 bg-white px-6 py-4">
        <p className="mb-3 text-xs font-semibold tracking-wide text-slate-400 uppercase">
          Parcours des pages
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {pages.map((page, index) => (
            <div key={page.id} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (page.type !== 'ending') setActivePageId(page.id)
                }}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                  sourceId === page.id
                    ? 'border-[#60a5fa] bg-[#eff6ff] text-slate-900 shadow-sm'
                    : page.type === 'ending'
                      ? 'cursor-default border-slate-200 bg-slate-50 text-slate-600'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                }`}
              >
                <PageTypeGlyph type={page.type} className="h-6 w-6" iconSize={12} />
                {label(page)}
              </button>
              {index < pages.length - 1 ? (
                <ChevronRight size={16} className="text-slate-300" aria-hidden />
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-6">
        {!activePage || activePage.type === 'ending' ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
            Sélectionnez une page (Cover ou Formulaire) pour définir où elle mène.
          </div>
        ) : (
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="flex items-start gap-3">
              <PageTypeGlyph type={activePage.type} className="h-10 w-10" iconSize={18} />
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Après « {label(activePage)} », où aller ?
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Les conditions sont testées dans l’ordre. Si aucune ne matche, on suit DEFAULT.
                </p>
              </div>
            </div>

            {/* Branches conditionnelles */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-800">Branches conditionnelles</h4>
                <button
                  type="button"
                  onClick={addBranch}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563eb] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#1d4ed8]"
                >
                  <Plus size={15} strokeWidth={2.5} aria-hidden />
                  Ajouter une branche
                </button>
              </div>

              {conditionalRules.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
                  Aucune branche — le parcours suit uniquement DEFAULT.
                </p>
              ) : (
                conditionalRules.map((rule, index) => (
                  <article
                    key={rule.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#2563eb]">
                        SI #{index + 1}
                      </span>
                      <span className="text-xs text-slate-400">{branchSummary(rule)}</span>
                      <button
                        type="button"
                        onClick={() => removeRule(rule.id)}
                        className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Supprimer la branche"
                      >
                        <Trash2 size={14} aria-hidden />
                      </button>
                    </div>

                    <button
                      ref={editingRuleId === rule.id ? conditionBtnRef : undefined}
                      type="button"
                      onClick={() => setEditingRuleId(rule.id)}
                      className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#93c5fd] bg-[#f8fbff] px-3 py-2.5 text-sm font-semibold text-[#2563eb] hover:bg-[#eff6ff]"
                    >
                      <GitFork size={15} aria-hidden />
                      {rule.logic && visibilityLogicHasRules(rule.logic)
                        ? 'Modifier la condition'
                        : 'Définir la condition'}
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-slate-500">alors aller à</span>
                      <select
                        value={rule.targetPageId}
                        onChange={(e) => updateRule(rule.id, { targetPageId: e.target.value })}
                        className="min-w-[180px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900"
                      >
                        {targets.map((t) => (
                          <option key={t.id} value={t.id}>
                            {label(t)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </article>
                ))
              )}
            </section>

            {/* DEFAULT */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold tracking-wide text-slate-600">
                  DEFAULT
                </span>
                <span className="text-sm text-slate-500">si aucune condition ne matche</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-slate-500">aller à</span>
                <select
                  value={defaultTargetId}
                  onChange={(e) => setDefaultTarget(e.target.value)}
                  className="min-w-[180px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900"
                >
                  {targets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {label(t)}
                    </option>
                  ))}
                </select>
              </div>
            </section>
          </div>
        )}
      </div>

      {editingRule && sourceId ? (
        <ConditionalLogicBuilder
          open
          onClose={() => setEditingRuleId(null)}
          logic={editingRule.logic ?? null}
          onChange={(next: VisibilityGroup | null) =>
            updateRule(editingRule.id, { logic: next, conditions: [], isDefault: false })
          }
          questions={questions}
          pages={pages}
          calculations={form.calculations}
          anchorRef={conditionBtnRef}
          allowedKinds={activePage?.type === 'cover' ? COVER_REF_KINDS : undefined}
        />
      ) : null}
    </div>
  )
}
