import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { FormResultsField, FormSubmissionRow } from '../../../../forms/types'
import {
  buildChoiceBreakdown,
  buildDropOffFunnel,
  buildSubmissionsOverTime,
  countAnsweredSubmissions,
  formatSubmittedAt,
  isChoiceField,
  isTextLikeField,
  latestTextAnswers,
} from './resultsAnalytics'

type SummaryDashboardProps = {
  fields: FormResultsField[]
  submissions: FormSubmissionRow[]
  viewCount: number
  submissionCount: number
  completionRate: number | null
}

export function SummaryDashboard({
  fields,
  submissions,
  viewCount,
  submissionCount,
  completionRate,
}: SummaryDashboardProps) {
  const overTime = useMemo(() => buildSubmissionsOverTime(submissions, 14), [submissions])
  const funnel = useMemo(
    () => buildDropOffFunnel(viewCount, fields, submissions),
    [viewCount, fields, submissions],
  )

  const choiceFields = fields.filter((field) => isChoiceField(field.fieldType))
  const textFields = fields.filter((field) => isTextLikeField(field.fieldType))

  return (
    <div className="space-y-6 overflow-auto pb-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Soumissions" value={String(submissionCount)} hint="Réponses complètes" />
        <MetricCard label="Vues" value={String(viewCount)} hint="Ouvertures de la page publique" />
        <MetricCard
          label="Complétion"
          value={
            completionRate == null
              ? '—'
              : `${completionRate.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`
          }
          hint="Soumissions / vues"
        />
        <MetricCard label="Questions" value={String(fields.length)} hint="Champs analysés" />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Soumissions dans le temps</h3>
            <p className="mt-0.5 text-xs text-slate-500">14 derniers jours</p>
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={overTime} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="submissionsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: '1px solid #e2e8f0',
                  fontSize: 12,
                }}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.day ? String(payload[0].payload.day) : ''
                }
                formatter={(value) => [String(value ?? 0), 'Soumissions']}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="#2563eb"
                strokeWidth={2}
                fill="url(#submissionsFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-900">
          Taux d&apos;abandon <span className="font-medium text-slate-500">(estimé)</span>
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Estimation basée sur les réponses présentes dans les soumissions complètes — pas un
          suivi temps réel du parcours visiteur.
        </p>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={funnel.map((step) => ({
                ...step,
                shortLabel:
                  step.label.length > 18 ? `${step.label.slice(0, 16)}…` : step.label,
              }))}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis
                type="category"
                dataKey="shortLabel"
                width={120}
                tick={{ fill: '#334155', fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                formatter={(value, _name, item) => {
                  const payload = item?.payload as { percentOfViews?: number; dropOffFromPrevious?: number | null }
                  return [
                    `${value} (${payload.percentOfViews ?? 0}% des vues${
                      payload.dropOffFromPrevious != null
                        ? ` · −${payload.dropOffFromPrevious}% vs étape préc.`
                        : ''
                    })`,
                    'Répondants',
                  ]
                }}
                labelFormatter={(_, payload) => String(payload?.[0]?.payload?.label ?? '')}
              />
              <Bar dataKey="count" fill="#0f172a" radius={[0, 6, 6, 0]} barSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Ventilation par question</h3>
        <div className="grid gap-4 xl:grid-cols-2">
          {choiceFields.map((field) => {
            const breakdown = buildChoiceBreakdown(field, submissions)
            const answered = countAnsweredSubmissions(field, submissions)
            return (
              <div
                key={field.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <p className="text-sm font-semibold text-slate-900">{field.label}</p>
                <p className="mt-0.5 text-xs uppercase tracking-wide text-slate-400">
                  {field.fieldType === 'RATING' ? 'Note' : 'Choix'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {answered} / {submissionCount} ont répondu
                  {answered > 0 && answered < submissionCount
                    ? ' · % calculés sur les répondants'
                    : ''}
                </p>
                {breakdown.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">Pas encore de réponses.</p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {breakdown.map((item) => (
                      <li key={item.option}>
                        <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-slate-700">{item.option}</span>
                          <span className="text-slate-500">
                            {item.count} · {item.percent}%
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#2563eb] transition-all"
                            style={{ width: `${Math.min(100, item.percent)}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })}

          {textFields.map((field) => {
            const answered = countAnsweredSubmissions(field, submissions)
            const latest = latestTextAnswers(field, submissions, 5)
            return (
              <div
                key={field.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <p className="text-sm font-semibold text-slate-900">{field.label}</p>
                <p className="mt-0.5 text-xs uppercase tracking-wide text-slate-400">Texte</p>
                <p className="mt-1 text-xs text-slate-500">
                  {answered} / {submissionCount} ont répondu
                  {answered > 5 ? ' · 5 dernières affichées' : ''}
                </p>
                {latest.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">Pas encore de réponses.</p>
                ) : (
                  <div className="mt-4 space-y-2">
                    {latest.map((item) => (
                      <article
                        key={item.id}
                        className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5"
                      >
                        <p className="text-sm text-slate-800">{item.value}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {formatSubmittedAt(item.submittedAt)}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )
          })}

          {fields.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 xl:col-span-2">
              Ajoutez des questions pour voir la ventilation des réponses.
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

function MetricCard({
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
