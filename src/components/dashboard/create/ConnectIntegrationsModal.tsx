import { IntegrationBrandIcon } from '../forms/integrationIcons'

export type ConnectIntegrationId =
  | 'airtable'
  | 'notion'
  | 'googlesheets'
  | 'hubspot'
  | 'smartsuite'
  | 'monday'
  | 'attio'
  | 'salesforce'

export const connectIntegrations: {
  id: ConnectIntegrationId
  name: string
}[] = [
  { id: 'airtable', name: 'Airtable' },
  { id: 'notion', name: 'Notion' },
  { id: 'googlesheets', name: 'Google Sheets' },
  { id: 'hubspot', name: 'HubSpot' },
  { id: 'smartsuite', name: 'SmartSuite' },
  { id: 'monday', name: 'Monday' },
  { id: 'attio', name: 'Attio' },
  { id: 'salesforce', name: 'Salesforce' },
]

type ConnectIntegrationsModalProps = {
  onBack: () => void
  onClose: () => void
  onSelect: (id: ConnectIntegrationId) => void
  onMoreIntegrations?: () => void
}

export function ConnectIntegrationsModal({
  onBack,
  onClose,
  onSelect,
  onMoreIntegrations,
}: ConnectIntegrationsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="connect-integrations-title"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Retour"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
            >
              ←
            </button>
            <h2 id="connect-integrations-title" className="text-lg font-semibold text-slate-900">
              Choisir une intégration
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        <div className="px-5 py-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {connectIntegrations.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 px-3 py-5 text-center transition hover:border-slate-300 hover:bg-slate-50"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm">
                  <IntegrationBrandIcon id={item.id} className="h-7 w-7" />
                </span>
                <span className="text-sm font-semibold text-slate-900">{item.name}</span>
              </button>
            ))}
          </div>

          <p className="mt-6 text-center text-sm text-slate-400">
            Ou,{' '}
            <button
              type="button"
              onClick={onMoreIntegrations}
              className="font-medium text-slate-700 underline decoration-dotted underline-offset-4 hover:text-slate-900"
            >
              connectez 50+ autres intégrations
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}

/** Stack Notion / Airtable / Google Sheets for the start card */
export function ConnectAppsStack({ className = 'h-14 w-14' }: { className?: string }) {
  return (
    <span className={`relative inline-flex items-center justify-center ${className}`}>
      <span className="absolute left-0 top-1 z-0 flex h-8 w-8 -rotate-6 items-center justify-center rounded-lg border border-slate-200 bg-white shadow-sm">
        <IntegrationBrandIcon id="notion" className="h-4 w-4" />
      </span>
      <span className="relative z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white shadow-md">
        <IntegrationBrandIcon id="airtable" className="h-5 w-5" />
      </span>
      <span className="absolute right-0 top-1 z-0 flex h-8 w-8 rotate-6 items-center justify-center rounded-lg border border-slate-200 bg-white shadow-sm">
        <IntegrationBrandIcon id="googlesheets" className="h-4 w-4" />
      </span>
    </span>
  )
}
