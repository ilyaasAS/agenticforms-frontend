import { useMemo, useState } from 'react'
import { DashboardLayout } from './DashboardLayout'
import {
  formAnalyticsList,
  getAnalyticsByFormId,
  getResponsesByFormId,
  type FormResponse,
} from './analyticsData'

function sentimentStyles(sentiment: FormResponse['sentiment']) {
  if (sentiment === 'Positif') {
    return 'bg-emerald-100 text-emerald-700'
  }
  if (sentiment === 'Négatif') {
    return 'bg-red-100 text-red-700'
  }
  return 'bg-slate-100 text-slate-600'
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
    </div>
  )
}

export function AnalyticsPage() {
  const [selectedFormId, setSelectedFormId] = useState(formAnalyticsList[0]?.formId ?? 1)

  const analytics = useMemo(() => getAnalyticsByFormId(selectedFormId), [selectedFormId])
  const responses = useMemo(() => getResponsesByFormId(selectedFormId), [selectedFormId])

  if (!analytics) {
    return (
      <DashboardLayout>
        <main className="flex-1 px-5 py-8 sm:px-8 lg:px-10">
          <p className="text-slate-500">Aucune donnée disponible.</p>
        </main>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <main className="flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-5xl">
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">
            Analyses & Réponses
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Visualisez les résultats et les rapports générés par l&apos;IA.
          </p>

          <div className="mt-6">
            <label className="block max-w-md">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">
                Formulaire analysé
              </span>
              <select
                value={selectedFormId}
                onChange={(event) => setSelectedFormId(Number(event.target.value))}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              >
                {formAnalyticsList.map((form) => (
                  <option key={form.formId} value={form.formId}>
                    {form.formTitle}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total réponses" value={String(analytics.totalResponses)} />
            <StatCard label="Dernière soumission" value={analytics.lastSubmission} />
            <StatCard label="Sentiment global" value={analytics.sentiment} />
            <StatCard label="Score de satisfaction" value={`${analytics.sentimentScore}%`} />
          </div>

          <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">Résumé IA</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {analytics.globalSummary}
            </p>
          </section>

          <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">Tendances détectées</h2>
            <ul className="mt-4 space-y-2">
              {analytics.trends.map((trend) => (
                <li
                  key={trend}
                  className="flex items-start gap-2 text-sm text-slate-600 before:mt-1.5 before:h-1.5 before:w-1.5 before:shrink-0 before:rounded-full before:bg-[#2563eb] before:content-['']"
                >
                  {trend}
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-6">
            <h2 className="text-lg font-semibold text-slate-900">Réponses récentes</h2>
            <div className="mt-4 space-y-3">
              {responses.length === 0 ? (
                <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
                  Aucune réponse pour ce formulaire.
                </p>
              ) : (
                responses.map((response) => (
                  <article
                    key={response.id}
                    className="rounded-xl border border-slate-200 bg-white px-5 py-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900">{response.preview}</p>
                        <p className="mt-1 text-xs text-slate-500">{response.submittedAt}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${sentimentStyles(response.sentiment)}`}
                      >
                        {response.sentiment}
                      </span>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      </main>
    </DashboardLayout>
  )
}
