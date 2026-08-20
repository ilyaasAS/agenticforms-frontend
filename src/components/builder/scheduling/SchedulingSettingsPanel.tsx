import { Trash2, X } from 'lucide-react'
import { SettingsReferenceField } from '../logic/SettingsReferenceField'
import { type SchedulingMeta } from './schedulingMeta'
import type { CalendlyEventType } from '../../../api/calendlyApi'

type SchedulingSettingsPanelProps = {
  meta: SchedulingMeta
  fieldConnected: boolean
  events: CalendlyEventType[]
  onChange: (patch: Partial<SchedulingMeta>) => void
  onConnectCalendly: () => void
  onRefreshEvents: () => void
  onSelectEvent: (url: string, eventName: string, durationMinutes?: number | null) => void
  onDisconnect: () => void
  onClose: () => void
}

function CalendlyGlyph() {
  return (
    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#ede9fe] text-[#7c3aed]">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
        <rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth="1.8" />
        <path d="M4 9h16M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </span>
  )
}

export function SchedulingSettingsPanel({
  meta,
  fieldConnected,
  events,
  onChange,
  onConnectCalendly,
  onRefreshEvents,
  onSelectEvent,
  onDisconnect,
  onClose,
}: SchedulingSettingsPanelProps) {
  const knownUrls = new Set(events.map((event) => event.schedulingUrl).filter(Boolean))

  return (
    <aside
      data-form-settings-panel
      className="flex h-full w-80 shrink-0 flex-col border-l border-slate-200 bg-white"
    >
      <header className="flex items-start justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <CalendlyGlyph />
          <p className="text-sm font-semibold text-slate-900">Calendly</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X size={16} />
        </button>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto px-4 py-4">
        <section>
          <p className="mb-3 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            Basique
          </p>

          <p className="mb-1.5 text-sm font-medium text-slate-800">Connexion Calendly</p>
          {fieldConnected ? (
            <>
              <p className="text-sm text-slate-600">Connexion réussie</p>
              <button
                type="button"
                onClick={onDisconnect}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Trash2 size={15} strokeWidth={2} aria-hidden />
                Déconnecter
              </button>
            </>
          ) : (
            <>
              <p className="mb-3 text-sm text-slate-500">
                Cliquez sur « Connecter Calendly » pour configurer.
              </p>
              <button
                type="button"
                onClick={onConnectCalendly}
                className="w-full rounded-lg bg-[#006BFF] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0056d6]"
              >
                Connecter Calendly
              </button>
            </>
          )}

          {fieldConnected ? (
            <div className="mt-5">
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-sm font-medium text-slate-800">Choisir un événement</p>
                <button
                  type="button"
                  onClick={onRefreshEvents}
                  className="text-xs font-medium text-[#006BFF] hover:underline"
                >
                  Rafraîchir
                </button>
              </div>
              <select
                value={meta.url}
                onChange={(event) => {
                  const url = event.target.value
                  const match = events.find((item) => item.schedulingUrl === url)
                  onSelectEvent(url, match?.name ?? '', match?.durationMinutes)
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none"
              >
                <option value="">Choisir un événement</option>
                {events.map((event) => (
                  <option key={event.uri || event.schedulingUrl} value={event.schedulingUrl}>
                    {event.name}
                  </option>
                ))}
                {meta.url && !knownUrls.has(meta.url) ? (
                  <option value={meta.url}>{meta.eventName.trim() || meta.url}</option>
                ) : null}
              </select>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                Assurez-vous que votre événement est public dans le tableau de bord Calendly.
              </p>
            </div>
          ) : null}
        </section>

        <section>
          <p className="mb-3 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            préremplissages Calendly
          </p>
          <div className="space-y-3">
            <SettingsReferenceField
              label="E-mail"
              value={meta.prefillEmail}
              onChange={(value) => onChange({ prefillEmail: value })}
              placeholder="Référencez un champ e-mail"
            />
            <SettingsReferenceField
              label="Nom"
              value={meta.prefillName}
              onChange={(value) => onChange({ prefillName: value })}
              placeholder="Référencez un champ nom"
            />
            <SettingsReferenceField
              label="Date"
              value={meta.prefillDate}
              onChange={(value) => onChange({ prefillDate: value })}
              placeholder="Optionnel"
            />
          </div>
        </section>
      </div>
    </aside>
  )
}
