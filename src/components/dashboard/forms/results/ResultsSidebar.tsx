import type { ResultsTab } from './resultsAnalytics'

const TABS: Array<{ id: ResultsTab; label: string }> = [
  { id: 'submissions', label: 'Soumissions' },
  { id: 'in_progress', label: 'En cours' },
  { id: 'summary', label: 'Résumé' },
  { id: 'analytics', label: 'Analytics' },
]

type ResultsSidebarProps = {
  activeTab: ResultsTab
  onChangeTab: (tab: ResultsTab) => void
  submissionCount: number
  inProgressCount?: number
}

function LockIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3 w-3"
      aria-hidden="true"
    >
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

export function ResultsSidebar({
  activeTab,
  onChangeTab,
  submissionCount,
  inProgressCount = 0,
}: ResultsSidebarProps) {
  return (
    <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white p-3 md:flex md:flex-col">
      <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        Résultats
      </p>
      <nav className="space-y-1">
        {TABS.map((tab) => {
          const badge =
            tab.id === 'submissions'
              ? submissionCount
              : tab.id === 'in_progress'
                ? inProgressCount
                : 0
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>{tab.label}</span>
              {badge > 0 ? (
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {badge}
                </span>
              ) : null}
            </button>
          )
        })}
      </nav>

      <div className="mt-auto space-y-2 pt-6">
        <button
          type="button"
          disabled
          title="Bientôt disponible"
          aria-label="Lier à une BDD — bientôt disponible"
          className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-400"
        >
          <span aria-hidden="true">⧉</span>
          <span>Lier à une BDD</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
            <LockIcon />
            Bientôt
          </span>
        </button>
      </div>
    </aside>
  )
}
