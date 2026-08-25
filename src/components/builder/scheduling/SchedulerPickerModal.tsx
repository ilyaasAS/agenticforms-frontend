import { createPortal } from 'react-dom'
import { Lock } from 'lucide-react'
import {
  CalComLogo,
  CalendlyLogo,
  GoogleCalendarLogo,
  OutlookLogo,
} from '../../brand/brandLogos'

type SchedulerId = 'native' | 'calendly' | 'calcom'

type SchedulerPickerModalProps = {
  onClose: () => void
  onSelect: (id: SchedulerId) => void
}

function ComingSoonBadge() {
  return (
    <span
      className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-200/90 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600"
      title="Bientôt disponible"
    >
      <Lock size={10} strokeWidth={2.5} aria-hidden />
      Bientôt
    </span>
  )
}

export function SchedulerPickerModal({ onClose, onSelect }: SchedulerPickerModalProps) {
  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4"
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
            <span className="mb-4 flex items-center gap-3">
              <GoogleCalendarLogo className="h-12 w-12" />
              <OutlookLogo className="h-12 w-12" />
            </span>
            <span className="text-sm font-semibold text-slate-900">Planification</span>
            <span className="mt-1 text-xs text-slate-500">Planification native via AgenticForms</span>
          </button>

          <button
            type="button"
            onClick={() => onSelect('calendly')}
            className="relative flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center transition hover:border-slate-300 hover:shadow-sm"
          >
            <span className="mb-4">
              <CalendlyLogo />
            </span>
            <span className="text-sm font-semibold text-slate-900">Calendly</span>
          </button>

          <button
            type="button"
            disabled
            title="Bientôt disponible"
            aria-label="Cal.com — bientôt disponible"
            className="relative flex cursor-not-allowed flex-col items-center rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center opacity-70"
          >
            <ComingSoonBadge />
            <span className="mb-4">
              <CalComLogo />
            </span>
            <span className="text-sm font-semibold text-slate-900">Cal.com</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
