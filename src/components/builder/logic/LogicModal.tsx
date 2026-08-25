import { useCallback, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useFormEditor } from '../../dashboard/forms/FormEditorContext'
import { CalculationsPanel } from './CalculationsPanel'
import { PageLogicView } from './PageLogicView'
import { type Calculation, type LogicRule } from './types'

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

  const handleCreateCalculation = useCallback(
    (created: Calculation) => {
      const next = [...form.calculations, created]
      setSelectedCalculationId(created.id)
      void persist(form.logicRules, next).catch(() => undefined)
    },
    [form.calculations, form.logicRules, persist],
  )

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

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/45 p-4 sm:p-8"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex h-[min(720px,calc(100vh-4rem))] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Logic"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3">
          <nav className="flex gap-1 rounded-xl bg-slate-100 p-1" aria-label="Logic tabs">
            <button
              type="button"
              onClick={() => setTab('page_logic')}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                tab === 'page_logic'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Logique de page
            </button>
            <button
              type="button"
              onClick={() => setTab('calculations')}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                tab === 'calculations'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Calculs ({form.calculations.length})
            </button>
          </nav>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} aria-hidden />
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

        {isSaving ? (
          <p className="border-t border-slate-100 px-4 py-1.5 text-center text-[11px] text-slate-400">
            Enregistrement…
          </p>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}
