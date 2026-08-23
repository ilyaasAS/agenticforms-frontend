import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { FormResultsField, FormSubmissionRow } from '../../../../forms/types'
import { buildDropOffFunnel } from './resultsAnalytics'

const PIE_COLORS = ['#0f172a', '#2563eb', '#94a3b8']

type AnalyticsDashboardProps = {
  fields: FormResultsField[]
  submissions: FormSubmissionRow[]
  viewCount: number
  submissionCount: number
  completionRate: number | null
}

export function AnalyticsDashboard({
  fields,
  submissions,
  viewCount,
  submissionCount,
  completionRate,
}: AnalyticsDashboardProps) {
  const funnel = useMemo(
    () => buildDropOffFunnel(viewCount, fields, submissions),
    [viewCount, fields, submissions],
  )

  const abandonedEstimate = Math.max(0, viewCount - submissionCount)
  const conversionSlices = [
    { name: 'Complétées', value: submissionCount },
    { name: 'Abandons estimés', value: abandonedEstimate },
    ...(viewCount === 0 && submissionCount === 0
      ? [{ name: 'Aucune donnée', value: 1 }]
      : []),
  ].filter((slice) => slice.value > 0)

  const dropOffByStep = funnel
    .filter((step) => step.dropOffFromPrevious != null && step.dropOffFromPrevious > 0)
    .map((step) => ({
      label: step.label.length > 22 ? `${step.label.slice(0, 20)}…` : step.label,
      fullLabel: step.label,
      dropOff: step.dropOffFromPrevious ?? 0,
    }))

  return (
    <div className="space-y-6 overflow-auto pb-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Metric
          label="Taux de conversion"
          value={
            completionRate == null
              ? '—'
              : `${completionRate.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`
          }
          hint="Visiteurs qui soumettent"
        />
        <Metric
          label="Abandons estimés"
          value={String(abandonedEstimate)}
          hint="Vues sans soumission finale"
        />
        <Metric
          label="Étapes du parcours"
          value={String(Math.max(1, fields.length + 2))}
          hint="Ouverture + questions + envoi"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900">Conversion vs abandon</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Estimation basée sur les vues publiques et les soumissions enregistrées
          </p>
          <div className="mt-2 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={conversionSlices}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {conversionSlices.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={
                        entry.name === 'Aucune donnée'
                          ? '#e2e8f0'
                          : PIE_COLORS[index % PIE_COLORS.length]
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
            {conversionSlices
              .filter((slice) => slice.name !== 'Aucune donnée')
              .map((slice, index) => (
                <li key={slice.name} className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                  />
                  {slice.name} · {slice.value}
                </li>
              ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900">
            Abandon par étape <span className="font-medium text-slate-500">(estimé)</span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Estimation à partir des réponses présentes dans les soumissions complètes
          </p>
          {dropOffByStep.length === 0 ? (
            <div className="mt-10 text-center text-sm text-slate-500">
              Pas encore assez de données pour calculer les abandons par étape.
            </div>
          ) : (
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dropOffByStep} margin={{ top: 8, right: 8, left: 0, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                    height={60}
                    tick={{ fill: '#64748b', fontSize: 10 }}
                  />
                  <YAxis
                    unit="%"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={40}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    formatter={(value) => [`${value}%`, 'Abandon']}
                    labelFormatter={(_, payload) =>
                      String(payload?.[0]?.payload?.fullLabel ?? '')
                    }
                  />
                  <Bar dataKey="dropOff" fill="#f43f5e" radius={[6, 6, 0, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-900">Parcours détaillé</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                <th className="px-3 py-2 font-semibold">Étape</th>
                <th className="px-3 py-2 font-semibold">Répondants</th>
                <th className="px-3 py-2 font-semibold">% des vues</th>
                <th className="px-3 py-2 font-semibold">Abandon vs préc.</th>
              </tr>
            </thead>
            <tbody>
              {funnel.map((step) => (
                <tr key={step.key} className="border-b border-slate-50">
                  <td className="px-3 py-2.5 font-medium text-slate-800">{step.label}</td>
                  <td className="px-3 py-2.5 text-slate-600">{step.count}</td>
                  <td className="px-3 py-2.5 text-slate-600">{step.percentOfViews}%</td>
                  <td className="px-3 py-2.5 text-slate-600">
                    {step.dropOffFromPrevious == null ? '—' : `−${step.dropOffFromPrevious}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function Metric({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint: string
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  )
}
