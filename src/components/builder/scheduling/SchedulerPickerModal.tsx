type SchedulerId = 'native' | 'calendly' | 'calcom'

type SchedulerPickerModalProps = {
  onClose: () => void
  onSelect: (id: SchedulerId) => void
}

function GoogleCalendarIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
      <rect x="2" y="6" width="28" height="24" rx="3" fill="#fff" stroke="#1A73E8" strokeWidth="2" />
      <path fill="#1A73E8" d="M2 6h28v7H2z" />
      <rect x="7" y="2" width="3" height="7" rx="1" fill="#EA4335" />
      <rect x="22" y="2" width="3" height="7" rx="1" fill="#FBBC04" />
      <rect x="10" y="16" width="4" height="4" rx="0.6" fill="#34A853" />
      <rect x="16" y="16" width="4" height="4" rx="0.6" fill="#1A73E8" />
      <rect x="22" y="16" width="4" height="4" rx="0.6" fill="#EA4335" />
    </svg>
  )
}

function OutlookIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
      <rect x="12" y="8" width="18" height="16" rx="1.5" fill="#28A8EA" />
      <rect x="2" y="6" width="16" height="20" rx="2" fill="#185ABD" />
      <path fill="#fff" d="M6 12.2h8v1.6h-3.2V20H8.4v-6.2H6z" />
    </svg>
  )
}

function CalendlyLogo() {
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden>
      <circle cx="24" cy="24" r="24" fill="#006BFF" />
      <path
        fill="#fff"
        d="M24 10c-7.7 0-14 6.3-14 14s6.3 14 14 14 14-6.3 14-14c0-1.1-.1-2.1-.4-3.1h-6.3c.4 1 .6 2 .6 3.1 0 4.4-3.6 8-8 8s-8-3.6-8-8 3.6-8 8-8c1.1 0 2.1.2 3.1.6V10.4C26.1 10.1 25.1 10 24 10z"
      />
    </svg>
  )
}

function CalComLogo() {
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden>
      <rect width="48" height="48" rx="12" fill="#111827" />
      <circle cx="24" cy="24" r="10" fill="none" stroke="#fff" strokeWidth="3" />
      <path d="M30 18 18 30" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function SchedulerPickerModal({ onClose, onSelect }: SchedulerPickerModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="scheduler-picker-title"
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-2">
          <h2 id="scheduler-picker-title" className="text-[17px] font-semibold text-slate-800">
            Sélectionnez un planificateur
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onSelect('native')}
            className="relative flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center transition hover:border-slate-300 hover:shadow-sm"
          >
            <span className="absolute left-3 top-3 rounded-full bg-[#fff4e5] px-2 py-0.5 text-[10px] font-semibold text-[#f97316]">
              Gratuit
            </span>
            <span className="mb-4 flex items-center gap-2">
              <GoogleCalendarIcon />
              <OutlookIcon />
            </span>
            <span className="text-sm font-semibold text-slate-900">Planification</span>
            <span className="mt-1 text-xs text-slate-500">Planification native via AgenticForms</span>
          </button>

          <button
            type="button"
            onClick={() => onSelect('calendly')}
            className="relative flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center transition hover:border-slate-300 hover:shadow-sm"
          >
            <span className="absolute left-3 top-3 text-[11px] font-medium text-slate-400">Prime</span>
            <span className="mb-4">
              <CalendlyLogo />
            </span>
            <span className="text-sm font-semibold text-slate-900">Calendly</span>
          </button>

          <button
            type="button"
            onClick={() => onSelect('calcom')}
            className="relative flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center transition hover:border-slate-300 hover:shadow-sm"
          >
            <span className="absolute left-3 top-3 text-[11px] font-medium text-slate-400">Prime</span>
            <span className="mb-4">
              <CalComLogo />
            </span>
            <span className="text-sm font-semibold text-slate-900">Cal.com</span>
          </button>
        </div>
      </div>
    </div>
  )
}
