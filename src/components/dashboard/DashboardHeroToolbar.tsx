import { siAirtable, siGooglesheets } from 'simple-icons'
import { BriefcaseIcon, MicIcon, PlusIcon, SlidersIcon } from './DashboardIcons'

function BrandIcon({ path, hex }: { path: string; hex: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path d={path} fill={`#${hex}`} />
    </svg>
  )
}

function ExcelIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <rect x="3" y="3" width="18" height="18" rx="2" fill="#217346" />
      <path
        d="M8 7.5 11.5 12 8 16.5M11.5 7.5H16v9h-4.5"
        stroke="#fff"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function GridIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <rect x="4" y="4" width="7" height="7" rx="1" fill="currentColor" />
      <rect x="13" y="4" width="7" height="7" rx="1" fill="currentColor" />
      <rect x="4" y="13" width="7" height="7" rx="1" fill="currentColor" />
      <rect x="13" y="13" width="7" height="7" rx="1" fill="currentColor" />
    </svg>
  )
}

export function DatabaseHeroToolbar() {
  return (
    <>
      <button
        type="button"
        className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
      >
        <span className="flex items-center -space-x-1">
          <BrandIcon path={siAirtable.path} hex={siAirtable.hex} />
          <BrandIcon path={siGooglesheets.path} hex={siGooglesheets.hex} />
          <ExcelIcon />
        </span>
        Importer
      </button>

      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Saisie vocale"
          className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <MicIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
        >
          <GridIcon />
          Créer
        </button>
      </div>
    </>
  )
}

export function DefaultHeroToolbar() {
  return (
    <>
      <div className="flex items-center gap-2 text-slate-500">
        <button
          type="button"
          aria-label="Ajouter"
          className="rounded p-2 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <PlusIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Options"
          className="rounded p-2 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <SlidersIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Modèles"
          className="rounded p-2 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <BriefcaseIcon className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Saisie vocale"
          className="rounded p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <MicIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          className="rounded-lg bg-[#2563eb] px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Construire
        </button>
      </div>
    </>
  )
}
