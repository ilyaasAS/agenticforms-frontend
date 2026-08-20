import { Link } from 'react-router-dom'
import type { FormResultsField, FormSubmissionRow } from '../../../../forms/types'
import { answerFor, formatSubmittedAt } from './resultsAnalytics'
import { AnswerDisplay } from './AnswerDisplay'

type SubmissionsTableProps = {
  formId: number
  fields: FormResultsField[]
  submissions: FormSubmissionRow[]
}

export function SubmissionsTable({ formId, fields, submissions }: SubmissionsTableProps) {
  const showRespondentEmail = submissions.some((row) => row.respondentEmail?.trim())

  if (submissions.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <div className="max-w-md">
          <h3 className="text-lg font-semibold text-slate-900">Aucune soumission</h3>
          <p className="mt-2 text-sm text-slate-500">
            Partagez votre formulaire pour commencer à collecter des réponses.
          </p>
          <Link
            to={`/dashboard/forms/${formId}/share`}
            className="mt-5 inline-flex rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Partager le formulaire
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 bg-slate-50">
            <tr className="border-b border-slate-200">
              <th className="whitespace-nowrap px-4 py-3 font-semibold text-slate-700">
                Date de soumission
              </th>
              {showRespondentEmail ? (
                <th className="whitespace-nowrap px-4 py-3 font-semibold text-slate-700">
                  E-mail connexion
                </th>
              ) : null}
              {fields.map((field) => (
                <th
                  key={field.id}
                  className="whitespace-nowrap px-4 py-3 font-semibold text-slate-700"
                >
                  {field.label}
                  {field.removed ? (
                    <span className="ml-1 font-normal text-slate-400">(retiré)</span>
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {submissions.map((row) => (
              <tr
                key={row.id}
                className="border-b border-slate-100 transition hover:bg-slate-50/80"
              >
                <td className="whitespace-nowrap px-4 py-3 align-top text-slate-600">
                  {formatSubmittedAt(row.submittedAt)}
                </td>
                {showRespondentEmail ? (
                  <td className="whitespace-nowrap px-4 py-3 align-top text-slate-600">
                    {row.respondentEmail?.trim() || '—'}
                  </td>
                ) : null}
                {fields.map((field) => {
                  const value = answerFor(row, field.id)
                  return (
                    <td
                      key={`${row.id}-${field.id}`}
                      className="max-w-[320px] px-4 py-3 align-top text-slate-800"
                    >
                      <AnswerDisplay field={field} value={value} />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
