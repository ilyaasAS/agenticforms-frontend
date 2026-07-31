import {
  GoogleFormsIcon,
  JotformIcon,
  SurveyMonkeyIcon,
  TypeformIcon,
} from './ImportBrandIcons'

export type ImportProviderId = 'typeform' | 'jotform' | 'surveymonkey' | 'googleforms'

export const importProviders: {
  id: ImportProviderId
  name: string
  description: string
}[] = [
  { id: 'typeform', name: 'Typeform', description: 'Importer un Typeform' },
  { id: 'jotform', name: 'Jotform', description: 'Importer un Jotform' },
  { id: 'surveymonkey', name: 'SurveyMonkey', description: 'Importer des enquêtes' },
  { id: 'googleforms', name: 'Google Forms', description: 'Importer un Google Form' },
]

type ImportThirdPartyModalProps = {
  onBack: () => void
  onClose: () => void
  onSelect: (id: ImportProviderId) => void
}

function ProviderIcon({ id }: { id: ImportProviderId }) {
  if (id === 'typeform') return <TypeformIcon className="h-7 w-7" />
  if (id === 'jotform') return <JotformIcon className="h-7 w-7" />
  if (id === 'surveymonkey') return <SurveyMonkeyIcon className="h-7 w-7" />
  return <GoogleFormsIcon className="h-7 w-7" />
}

export function ImportThirdPartyModal({
  onBack,
  onClose,
  onSelect,
}: ImportThirdPartyModalProps) {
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
        aria-labelledby="import-thirdparty-title"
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
            <h2 id="import-thirdparty-title" className="text-lg font-semibold text-slate-900">
              Choisir le type d’import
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

        <div className="grid grid-cols-2 gap-3 px-5 py-5 sm:grid-cols-3">
          {importProviders.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 px-3 py-6 text-center transition hover:border-slate-300 hover:bg-slate-50"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
                <ProviderIcon id={item.id} />
              </span>
              <span className="text-sm font-semibold text-slate-900">{item.name}</span>
              <span className="text-xs text-slate-500">{item.description}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
