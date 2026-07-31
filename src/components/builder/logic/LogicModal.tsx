import { useCallback, useState } from 'react'
import { useFormEditor } from '../../dashboard/forms/FormEditorContext'
import { CalculationsPanel } from './CalculationsPanel'
import { PageLogicView } from './PageLogicView'
import {
  createEmptyCalculation,
  type Calculation,
  type LogicRule,
} from './types'

type LogicTab = 'page_logic' | 'calculations'

type LogicModalProps = {
  onClose: () => void
}

export function LogicModal({ onClose }: LogicModalProps) {
  const { form, questions, setLogicDocument, isSaving } = useFormEditor()
  const [tab, setTab] = useState<LogicTab>('page_logic')
  const [selectedCalculationId, setSelectedCalculationId] = useState<string | null>(null)

  const persist = useCallback(
    async (logicRules: LogicRule[], calculations: Calculation[]) => {
      await setLogicDocument({ logicRules, calculations })
    },
    [setLogicDocument],
  )

  const handleRulesChange = useCallback(
    (logicRules: LogicRule[]) => {
      void persist(logicRules, form.calculations).catch(() => undefined)
    },
    [form.calculations, persist],
  )

  const handleCreateCalculation = useCallback(() => {
    const created = createEmptyCalculation()
    const next = [...form.calculations, created]
    setSelectedCalculationId(created.id)
    void persist(form.logicRules, next).catch(() => undefined)
  }, [form.calculations, form.logicRules, persist])

  const handleChangeCalculation = useCallback(
    (calculation: Calculation) => {
      const next = form.calculations.map((item) =>
        item.id === calculation.id ? calculation : item,
      )
      void persist(form.logicRules, next).catch(() => undefined)
    },
    [form.calculations, form.logicRules, persist],
  )

  const handleDeleteCalculation = useCallback(
    (id: string) => {
      const next = form.calculations.filter((item) => item.id !== id)
      void persist(form.logicRules, next).catch(() => undefined)
    },
    [form.calculations, form.logicRules, persist],
  )

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-slate-900/50 p-3 sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="logic-modal-title"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
          <div>
            <h2 id="logic-modal-title" className="text-base font-semibold text-slate-900">
              Logic & Calculations
            </h2>
            <p className="text-xs text-slate-500">
              {form.pages.length} page{form.pages.length > 1 ? 's' : ''} ·{' '}
              {form.logicRules.length} branche{form.logicRules.length > 1 ? 's' : ''} ·{' '}
              {form.calculations.length} calcul{form.calculations.length > 1 ? 's' : ''}
              {isSaving ? ' · Enregistrement…' : ''}
            </p>
          </div>

          <nav className="flex rounded-xl bg-slate-100 p-1" aria-label="Logic tabs">
            <button
              type="button"
              onClick={() => setTab('page_logic')}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
                tab === 'page_logic'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Page logic
            </button>
            <button
              type="button"
              onClick={() => setTab('calculations')}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
                tab === 'calculations'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Calculations
            </button>
          </nav>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            ✕
          </button>
        </header>

        <div className="min-h-0 flex-1">
          {tab === 'page_logic' ? (
            <PageLogicView
              pages={form.pages}
              questions={questions}
              logicRules={form.logicRules}
              onChangeRules={handleRulesChange}
            />
          ) : (
            <CalculationsPanel
              calculations={form.calculations}
              selectedId={selectedCalculationId}
              onSelect={setSelectedCalculationId}
              onCreate={handleCreateCalculation}
              onChange={handleChangeCalculation}
              onDelete={handleDeleteCalculation}
            />
          )}
        </div>
      </div>
    </div>
  )
}
