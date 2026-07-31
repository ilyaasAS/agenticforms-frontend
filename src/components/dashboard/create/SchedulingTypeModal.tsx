import { ModalShell } from './ModalShell'

type SchedulingTypeModalProps = {
  onClose: () => void
}

const schedulingOptions: Array<{
  id: string
  title: string
  description: string
  badge?: string
}> = [
  {
    id: 'one-on-one',
    title: 'Tête-à-tête',
    description: 'Un hôte et un invité',
    badge: 'Le plus courant',
  },
  {
    id: 'group',
    title: 'Réunion de groupe',
    description: 'Un hôte, plusieurs invités',
  },
  {
    id: 'collective',
    title: 'Réunion collective',
    description: 'Plusieurs hôtes et un invité',
  },
  {
    id: 'round-robin',
    title: 'Round robin',
    description: 'Un hôte choisi parmi le groupe',
  },
] 

function MeetingTypeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-5 w-5">
      <circle cx="12" cy="8" r="3" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M6 19c1.2-2.5 3.2-4 6-4s4.8 1.5 6 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function SchedulingTypeModal({ onClose }: SchedulingTypeModalProps) {
  return (
    <ModalShell
      title="Choisissez un type de réunion"
      subtitle="Planifiez des réunions sur votre Google Calendar"
      onClose={onClose}
      maxWidth="md"
    >
      <div className="space-y-3">
        {schedulingOptions.map(({ id, title, description, badge }) => (
          <button
            key={id}
            type="button"
            onClick={onClose}
            className="flex w-full items-center gap-4 rounded-xl border border-slate-200 px-4 py-4 text-left transition hover:border-slate-300 hover:bg-slate-50"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
              <MeetingTypeIcon />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900">{title}</span>
              <span className="mt-0.5 block text-xs text-slate-500">{description}</span>
            </span>
            {badge && (
              <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700">
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>
    </ModalShell>
  )
}
