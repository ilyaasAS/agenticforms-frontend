import { Check } from 'lucide-react'

export type FormProgressStep = {
  id: string
  label: string
}

export type FormProgressBarConfig = {
  enabled: boolean
  color: string
  steps: FormProgressStep[]
}

export function createDefaultProgressBar(color = '#e8d5b7'): FormProgressBarConfig {
  const stamp = Date.now()
  return {
    enabled: true,
    color,
    steps: [
      { id: `step-${stamp}-1`, label: 'Commencer' },
      { id: `step-${stamp}-2`, label: 'Détails' },
      { id: `step-${stamp}-3`, label: 'Dernière étape' },
    ],
  }
}

export function normalizeProgressBar(raw: unknown): FormProgressBarConfig | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  if (row.enabled !== true) return null
  const color = typeof row.color === 'string' && row.color.trim() ? row.color.trim() : '#e8d5b7'
  const stepsRaw = Array.isArray(row.steps) ? row.steps : []
  const steps: FormProgressStep[] = []
  for (const item of stepsRaw) {
    if (!item || typeof item !== 'object') continue
    const step = item as Record<string, unknown>
    const id = typeof step.id === 'string' && step.id.trim() ? step.id.trim() : `step-${steps.length + 1}`
    const label =
      typeof step.label === 'string' && step.label.trim() ? step.label.trim() : `Étape ${steps.length + 1}`
    steps.push({ id, label })
  }
  if (steps.length === 0) return null
  return { enabled: true, color, steps }
}

type FormProgressBarViewProps = {
  config: FormProgressBarConfig
  /** Id d’étape active pour la page courante. */
  currentStepId?: string | null
  /** Éditeur : clic ouvre les paramètres. */
  editable?: boolean
  onEdit?: () => void
  className?: string
}

/**
 * Stepper Fillout en haut de page : terminé ✓, actif •, à venir ○.
 */
export function FormProgressBarView({
  config,
  currentStepId,
  editable = false,
  onEdit,
  className = '',
}: FormProgressBarViewProps) {
  if (!config.enabled || config.steps.length === 0) return null

  const color = /^#[0-9a-fA-F]{6}$/.test(config.color) ? config.color : '#e8d5b7'
  const activeIndex = Math.max(
    0,
    config.steps.findIndex((step) => step.id === currentStepId),
  )

  const content = (
    <div className={`flex w-full items-start justify-center gap-0 px-2 py-3 ${className}`}>
      {config.steps.map((step, index) => {
        const done = index < activeIndex
        const current = index === activeIndex
        const upcoming = index > activeIndex
        return (
          <div key={step.id} className="flex min-w-0 flex-1 items-start last:flex-none">
            <div className="flex min-w-0 flex-col items-center gap-1.5">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                  upcoming ? 'bg-transparent' : ''
                }`}
                style={{
                  borderColor: color,
                  backgroundColor: done || current ? color : 'transparent',
                  color: done || current ? contrastFor(color) : color,
                }}
              >
                {done ? (
                  <Check size={14} strokeWidth={2.5} aria-hidden />
                ) : current ? (
                  <span className="h-2 w-2 rounded-full bg-current" aria-hidden />
                ) : null}
              </span>
              <span
                className="max-w-[5.5rem] text-center text-[11px] leading-tight font-medium break-words"
                style={{ color }}
              >
                {step.label}
              </span>
            </div>
            {index < config.steps.length - 1 ? (
              <div
                className="mt-3.5 h-0.5 min-w-[12px] flex-1"
                style={{ backgroundColor: color, opacity: done ? 1 : 0.35 }}
                aria-hidden
              />
            ) : null}
          </div>
        )
      })}
    </div>
  )

  if (!editable) return content

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation()
        onEdit?.()
      }}
      className="group relative w-full rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      aria-label="Modifier les paramètres de la barre de progression"
    >
      {content}
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg bg-slate-950/45 opacity-0 transition group-hover:opacity-100">
        <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow">
          Modifier les paramètres
        </span>
      </span>
    </button>
  )
}

function contrastFor(hex: string): string {
  const raw = hex.replace('#', '')
  if (raw.length !== 6) return '#0f172a'
  const r = Number.parseInt(raw.slice(0, 2), 16)
  const g = Number.parseInt(raw.slice(2, 4), 16)
  const b = Number.parseInt(raw.slice(4, 6), 16)
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luma > 0.62 ? '#0f172a' : '#ffffff'
}
