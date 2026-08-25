import { createPortal } from 'react-dom'
import { BlankFormIcon } from './CreateOptionIcons'
import {
  GoogleFormsIcon,
  MagicWandIcon,
  PdfFormIcon,
  SurveyMonkeyIcon,
  TypeformIcon,
} from './ImportBrandIcons'

export type ImportStartOptionId = 'agentic' | 'thirdparty' | 'pdf' | 'ai' | 'template'

type ImportStartModalProps = {
  onBack: () => void
  onClose: () => void
  onSelect: (id: ImportStartOptionId) => void
}

const options: {
  id: ImportStartOptionId
  title: string
  description: string
}[] = [
  {
    id: 'agentic',
    title: 'Formulaire AgenticForms',
    description: 'Importer un formulaire existant',
  },
  {
    id: 'thirdparty',
    title: 'Applications tierces',
    description: 'Importer depuis d’autres outils',
  },
  {
    id: 'pdf',
    title: 'PDF → Formulaire',
    description: 'Créer un formulaire via PDF',
  },
  {
    id: 'ai',
    title: 'Avec l’IA',
    description: 'Importer des questions en masse',
  },
  {
    id: 'template',
    title: 'Modèle',
    description: 'Designs préconçus',
  },
]

function OptionIcon({ id }: { id: ImportStartOptionId }) {
  if (id === 'agentic') {
    return (
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-amber-300 text-white">
        <BlankFormIcon className="h-7 w-7" />
      </span>
    )
  }
  if (id === 'thirdparty') {
    return (
      <span className="relative mb-4 flex h-14 w-20 items-center justify-center">
        <span className="absolute left-0 z-0 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white shadow-sm">
          <TypeformIcon className="h-6 w-6" />
        </span>
        <span className="absolute right-0 z-0 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white shadow-sm">
          <SurveyMonkeyIcon className="h-6 w-6" />
        </span>
        <span className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white shadow-md">
          <GoogleFormsIcon className="h-7 w-7" />
        </span>
      </span>
    )
  }
  if (id === 'pdf') {
    return (
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-500 text-white">
        <PdfFormIcon className="h-7 w-7" />
      </span>
    )
  }
  if (id === 'ai') {
    return (
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
        <MagicWandIcon />
      </span>
    )
  }
  return (
    <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true">
        <rect x="4" y="5" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.7" />
        <path d="M4 9h16M9 5v4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M8 13h3M8 16h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    </span>
  )
}

export function ImportStartModal({ onBack, onClose, onSelect }: ImportStartModalProps) {
  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-start-title"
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
            <h2 id="import-start-title" className="text-lg font-semibold text-slate-900">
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

        <div className="grid grid-cols-2 gap-3 px-5 py-6 sm:grid-cols-3">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelect(option.id)}
              className="flex flex-col items-center rounded-xl border border-slate-200 px-3 py-7 text-center transition hover:border-slate-300 hover:bg-slate-50"
            >
              <OptionIcon id={option.id} />
              <span className="text-sm font-semibold text-slate-900">{option.title}</span>
              <span className="mt-1 text-xs text-slate-500">{option.description}</span>
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}
