import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const DATABASE_TARGETS = [
  {
    id: 'notion',
    name: 'Notion',
    description: 'Synchroniser les réponses vers une base Notion.',
    accent: 'bg-slate-900 text-white',
  },
  {
    id: 'airtable',
    name: 'Airtable',
    description: 'Envoyer chaque soumission dans une table Airtable.',
    accent: 'bg-yellow-400 text-slate-900',
  },
  {
    id: 'google-sheets',
    name: 'Google Sheets',
    description: 'Remplir automatiquement une feuille de calcul.',
    accent: 'bg-emerald-600 text-white',
  },
] as const

type LinkDatabaseModalProps = {
  formId: number
  onClose: () => void
}

export function LinkDatabaseModal({ formId, onClose }: LinkDatabaseModalProps) {
  const navigate = useNavigate()
  const [selected, setSelected] = useState<(typeof DATABASE_TARGETS)[number]['id'] | null>(null)

  function goToIntegrate() {
    const query = selected ? `?connect=${selected}` : ''
    onClose()
    navigate(`/dashboard/forms/${formId}/integrate${query}`)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Lier à une base de données</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Choisissez une destination, puis configurez-la dans Intégrer.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700"
            aria-label="Fermer"
          >
            ✕
          </button>
        </header>

        <div className="space-y-2 px-5 py-4">
          {DATABASE_TARGETS.map((target) => (
            <button
              key={target.id}
              type="button"
              onClick={() => setSelected(target.id)}
              className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition ${
                selected === target.id
                  ? 'border-slate-900 bg-slate-50'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${target.accent}`}
              >
                {target.name.slice(0, 1)}
              </span>
              <span>
                <span className="block text-sm font-semibold text-slate-900">{target.name}</span>
                <span className="mt-0.5 block text-xs text-slate-500">{target.description}</span>
              </span>
            </button>
          ))}
        </div>

        <footer className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={goToIntegrate}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Continuer vers Intégrer
          </button>
        </footer>
      </div>
    </div>
  )
}
