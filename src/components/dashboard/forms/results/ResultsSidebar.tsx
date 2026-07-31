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
  onLinkDatabase: () => void
}

export function ResultsSidebar({
  activeTab,
  onChangeTab,
  submissionCount,
  onLinkDatabase,
}: ResultsSidebarProps) {
  return (
    <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white p-3 md:flex md:flex-col">
      <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        Résultats
      </p>
      <nav className="space-y-1">
        {TABS.map((tab) => (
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
            {tab.id === 'submissions' && submissionCount > 0 ? (
              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {submissionCount}
              </span>
            ) : null}
          </button>
        ))}
      </nav>

      <div className="mt-auto space-y-2 pt-6">
        <button
          type="button"
          onClick={onLinkDatabase}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <span aria-hidden="true">⧉</span>
          Lier à une BDD
        </button>
      </div>
    </aside>
  )
}
