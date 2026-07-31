import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toUserFacingErrorMessage } from '../../../api/client'
import { listFormSubmissions } from '../../../api/formApi'
import type { FormResults } from '../../../forms/types'
import { useFormDocument } from '../../../forms/useFormDocument'
import { useWorkspace } from '../../../workspace/WorkspaceContext'
import { FormEditorShell } from './FormEditorShell'
import { AnalyticsDashboard } from './results/AnalyticsDashboard'
import { InProgressView } from './results/InProgressView'
import { LinkDatabaseModal } from './results/LinkDatabaseModal'
import { ResultsSidebar } from './results/ResultsSidebar'
import {
  buildCsv,
  downloadCsv,
  type ResultsTab,
} from './results/resultsAnalytics'
import { ShareResultsModal } from './results/ShareResultsModal'
import { SubmissionsTable } from './results/SubmissionsTable'
import { SummaryDashboard } from './results/SummaryDashboard'

const TAB_TITLES: Record<ResultsTab, string> = {
  submissions: 'Soumissions',
  in_progress: 'En cours',
  summary: 'Résumé',
  analytics: 'Analytics',
}

export function FormResultsPage() {
  const { form, formId, questions, isFormReady, isLoading, error, retry, isInvalidId } =
    useFormDocument()
  const { activeWorkspaceId } = useWorkspace()

  const [activeTab, setActiveTab] = useState<ResultsTab>('submissions')
  const [results, setResults] = useState<FormResults | null>(null)
  const [resultsLoading, setResultsLoading] = useState(false)
  const [resultsError, setResultsError] = useState<string | null>(null)
  const [showLinkDb, setShowLinkDb] = useState(false)
  const [showShare, setShowShare] = useState(false)
  const [inProgressRefreshToken, setInProgressRefreshToken] = useState(0)
  const [inProgressRefreshing, setInProgressRefreshing] = useState(false)

  const loadResults = useCallback(async () => {
    if (activeWorkspaceId == null || formId == null) return
    setResultsLoading(true)
    setResultsError(null)
    try {
      const data = await listFormSubmissions(activeWorkspaceId, formId)
      setResults(data)
    } catch (err) {
      setResults(null)
      setResultsError(toUserFacingErrorMessage(err))
    } finally {
      setResultsLoading(false)
    }
  }, [activeWorkspaceId, formId])

  const handleRefresh = useCallback(() => {
    if (activeTab === 'in_progress') {
      setInProgressRefreshToken((token) => token + 1)
      return
    }
    void loadResults()
  }, [activeTab, loadResults])

  const refreshBusy =
    activeTab === 'in_progress' ? inProgressRefreshing : resultsLoading

  useEffect(() => {
    if (!isFormReady || activeWorkspaceId == null || formId == null) return
    void loadResults()
  }, [isFormReady, activeWorkspaceId, formId, loadResults])

  const fields = useMemo(() => {
    if (results?.fields?.length) {
      return [...results.fields].sort((a, b) => a.displayOrder - b.displayOrder)
    }
    return questions.map((question, index) => ({
      id: question.id_question,
      label: question.texte_question,
      displayOrder: index,
      fieldType: undefined,
      options: question.options,
    }))
  }, [questions, results])

  const submissions = results?.submissions ?? []
  const submissionCount = results?.submissionCount ?? submissions.length
  const viewCount = results?.viewCount ?? 0
  const completionRate = results?.completionRate ?? null

  const exportCsv = () => {
    if (submissions.length === 0) return
    const slug = form.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '')
    downloadCsv(`${slug || 'formulaire'}-reponses.csv`, buildCsv(fields, submissions))
  }

  if (isInvalidId) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white p-6">
        <p className="text-sm text-slate-600">Identifiant de formulaire invalide.</p>
        <Link to="/dashboard" className="text-sm font-medium text-[#2563eb] hover:underline">
          Retour au dashboard
        </Link>
      </div>
    )
  }

  if (isLoading && !isFormReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-sm font-medium text-slate-500">Chargement du formulaire…</p>
      </div>
    )
  }

  if (error && !isFormReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white p-6">
        <p className="max-w-md text-center text-sm text-red-700">{error}</p>
        <button
          type="button"
          onClick={retry}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700"
        >
          Réessayer
        </button>
      </div>
    )
  }

  return (
    <FormEditorShell
      activeTab="results"
      rightActions={
        <>
          <button
            type="button"
            onClick={() => setShowShare(true)}
            className="hidden rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
          >
            Partager les résultats
          </button>
          <button
            type="button"
            disabled={submissions.length === 0}
            onClick={exportCsv}
            className="hidden rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex"
          >
            Exporter CSV
          </button>
        </>
      }
    >
      <div className="flex min-h-[calc(100vh-57px)]">
        <ResultsSidebar
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          submissionCount={submissionCount}
          onLinkDatabase={() => setShowLinkDb(true)}
        />

        <main className="flex min-w-0 flex-1 flex-col bg-slate-50 p-4 sm:p-6">
          <div className="mb-4 flex gap-1 overflow-x-auto md:hidden">
            {(Object.keys(TAB_TITLES) as ResultsTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ${
                  activeTab === tab
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200'
                }`}
              >
                {TAB_TITLES[tab]}
              </button>
            ))}
          </div>

          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{TAB_TITLES[activeTab]}</h2>
              <p className="mt-1 text-sm text-slate-500">
                {submissionCount} réponse{submissionCount > 1 ? 's' : ''}
                {viewCount > 0 ? ` · ${viewCount} vue${viewCount > 1 ? 's' : ''}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowShare(true)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:hidden"
              >
                Partager
              </button>
              <button
                type="button"
                onClick={() => setShowLinkDb(true)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 md:hidden"
              >
                Lier à une BDD
              </button>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshBusy}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {refreshBusy ? (
                  <>
                    <span
                      className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"
                      aria-hidden
                    />
                    Actualisation…
                  </>
                ) : (
                  'Actualiser'
                )}
              </button>
              {activeTab === 'submissions' && (
                <button
                  type="button"
                  disabled={submissions.length === 0}
                  onClick={exportCsv}
                  className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 sm:hidden"
                >
                  Exporter CSV
                </button>
              )}
            </div>
          </div>

          {resultsError && (
            <div className="mb-4 flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-red-700">{resultsError}</p>
              <button
                type="button"
                onClick={() => void loadResults()}
                className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700"
              >
                Réessayer
              </button>
            </div>
          )}

          {resultsLoading && !results ? (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white">
              <p className="text-sm text-slate-500">Chargement des réponses…</p>
            </div>
          ) : activeTab === 'submissions' ? (
            <SubmissionsTable
              formId={form.id_form}
              fields={fields}
              submissions={submissions}
            />
          ) : activeTab === 'in_progress' ? (
            activeWorkspaceId == null ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Aucun espace de travail actif.
              </div>
            ) : (
              <InProgressView
                formId={form.id_form}
                workspaceId={activeWorkspaceId}
                fields={fields}
                refreshToken={inProgressRefreshToken}
                onLoadingChange={setInProgressRefreshing}
              />
            )
          ) : activeTab === 'summary' ? (
            <SummaryDashboard
              fields={fields}
              submissions={submissions}
              viewCount={viewCount}
              submissionCount={submissionCount}
              completionRate={completionRate}
            />
          ) : (
            <AnalyticsDashboard
              fields={fields}
              submissions={submissions}
              viewCount={viewCount}
              submissionCount={submissionCount}
              completionRate={completionRate}
            />
          )}
        </main>
      </div>

      {showLinkDb && (
        <LinkDatabaseModal formId={form.id_form} onClose={() => setShowLinkDb(false)} />
      )}
      {showShare && (
        <ShareResultsModal
          formId={form.id_form}
          formTitle={form.title}
          onClose={() => setShowShare(false)}
        />
      )}
    </FormEditorShell>
  )
}
