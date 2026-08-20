import { CircleHelp, Plus, Trash2 } from 'lucide-react'

import type { FormProgressBarConfig, FormProgressStep } from './FormProgressBarView'

type ProgressBarSettingsPanelProps = {
  config: FormProgressBarConfig
  /** Étape associée à la page active. */
  currentStepId: string | null | undefined
  onChangeConfig: (next: FormProgressBarConfig) => void
  onChangeCurrentStepId: (stepId: string | null) => void
  onDelete: () => void
  onClose: () => void
}

/** Panneau droit — barre de progression (FR Fillout). */
export function ProgressBarSettingsPanel({
  config,
  currentStepId,
  onChangeConfig,
  onChangeCurrentStepId,
  onDelete,
  onClose,
}: ProgressBarSettingsPanelProps) {
  const color = config.color?.trim() || '#e8d5b7'
  const steps = config.steps

  function updateStep(stepId: string, label: string) {
    onChangeConfig({
      ...config,
      steps: steps.map((step) => (step.id === stepId ? { ...step, label } : step)),
    })
  }

  function removeStep(stepId: string) {
    if (steps.length <= 1) return
    const nextSteps = steps.filter((step) => step.id !== stepId)
    onChangeConfig({ ...config, steps: nextSteps })
    if (currentStepId === stepId) {
      onChangeCurrentStepId(nextSteps[0]?.id ?? null)
    }
  }

  function addStep() {
    const step: FormProgressStep = {
      id: `step-${Date.now()}`,
      label: `Étape ${steps.length + 1}`,
    }
    onChangeConfig({ ...config, steps: [...steps, step] })
  }

  return (
    <aside className="flex w-72 shrink-0 flex-col border-l border-slate-200 bg-white">
      <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <rect x="3" y="14" width="4" height="7" rx="1" />
            <rect x="10" y="9" width="4" height="12" rx="1" />
            <rect x="17" y="4" width="4" height="17" rx="1" />
          </svg>
        </span>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-900">
          Barre de progression
        </p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Fermer"
        >
          ✕
        </button>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        <div>
          <p className="mb-2 text-sm font-medium text-slate-800">
            Étapes de la barre de progression <span className="text-rose-500">*</span>
          </p>
          <div className="space-y-2">
            {steps.map((step) => (
              <div key={step.id} className="flex items-center gap-1.5">
                <input
                  value={step.label}
                  onChange={(event) => updateStep(step.id, event.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
                />
                <button
                  type="button"
                  disabled={steps.length <= 1}
                  onClick={() => removeStep(step.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-50 hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-30"
                  aria-label="Supprimer l’étape"
                >
                  <Trash2 size={15} strokeWidth={2} />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addStep}
            className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-[#2563eb] hover:underline"
          >
            <Plus size={14} strokeWidth={2.5} aria-hidden />
            Ajouter une nouvelle étape
          </button>
        </div>

        <div>
          <div className="mb-1.5 flex items-center gap-1.5">
            <p className="text-sm font-medium text-slate-800">Progression de la page actuelle</p>
            <span
              className="inline-flex text-slate-400"
              title="Indique où en est cette page dans la barre de progression."
            >
              <CircleHelp size={14} strokeWidth={2} aria-hidden />
            </span>
          </div>
          <select
            value={currentStepId && steps.some((s) => s.id === currentStepId) ? currentStepId : steps[0]?.id}
            onChange={(event) => onChangeCurrentStepId(event.target.value || null)}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
          >
            {steps.map((step) => (
              <option key={step.id} value={step.id}>
                {step.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-slate-800">Couleur primaire</p>
          <label className="relative inline-flex h-8 w-10 cursor-pointer overflow-hidden rounded-md border border-slate-200 shadow-sm">
            <span className="absolute inset-0" style={{ backgroundColor: color }} aria-hidden />
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : '#e8d5b7'}
              onChange={(event) => onChangeConfig({ ...config, color: event.target.value })}
              className="absolute inset-0 cursor-pointer opacity-0"
              aria-label="Couleur primaire"
            />
          </label>
        </div>
      </div>

      <div className="border-t border-slate-100 p-3">
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
        >
          <Trash2 size={15} strokeWidth={2} aria-hidden />
          Supprimer la barre de progression
        </button>
      </div>
    </aside>
  )
}
