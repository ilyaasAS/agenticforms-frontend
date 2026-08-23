import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { toUserFacingErrorMessage } from '../../../../api/client'
import { listInProgressSessions } from '../../../../api/formApi'
import type { FormResultsField, InProgressSession } from '../../../../forms/types'
import { parseApiDate } from '../../../../forms/types'
import { AnswerDisplay } from './AnswerDisplay'

type InProgressViewProps = {
  formId: number
  workspaceId: number
  fields: FormResultsField[]
  /** Incrémente pour forcer un re-fetch depuis le header parent. */
  refreshToken?: number
  onLoadingChange?: (loading: boolean) => void
  onCountChange?: (count: number) => void
}

function formatActivity(iso: string): string {
  const date = parseApiDate(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date)
}

function answerValue(session: InProgressSession, fieldId: number): string {
  const value = session.answers[String(fieldId)]
  if (value == null || value === '') return ''
  return value
}

export function InProgressView({
  formId,
  workspaceId,
  fields,
  refreshToken = 0,
  onLoadingChange,
  onCountChange,
}: InProgressViewProps) {
  const [sessions, setSessions] = useState<InProgressSession[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const load = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = options?.silent === true
      if (!silent) {
        setLoading(true)
        onLoadingChange?.(true)
      }
      setError(null)
      try {
        const data = await listInProgressSessions(workspaceId, formId)
        setSessions(data)
        onCountChange?.(data.length)
      } catch (err) {
        setSessions([])
        onCountChange?.(0)
        setError(toUserFacingErrorMessage(err))
      } finally {
        if (!silent) {
          setLoading(false)
          onLoadingChange?.(false)
        }
      }
    },
    [formId, onCountChange, onLoadingChange, workspaceId],
  )

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => {
      void load({ silent: true })
    }, 15_000)
    return () => window.clearInterval(timer)
  }, [load])

  const prevRefreshToken = useRef(refreshToken)
  useEffect(() => {
    if (prevRefreshToken.current === refreshToken) return
    prevRefreshToken.current = refreshToken
    if (refreshToken <= 0) return
    void load()
  }, [refreshToken, load])

  if (loading && sessions.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white">
        <p className="text-sm text-slate-500">Chargement des sessions en cours…</p>
      </div>
    )
  }

  if (error && sessions.length === 0) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
        <p className="text-sm text-red-700">{error}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-2 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700"
        >
          Réessayer
        </button>
      </div>
    )
  }

  if (sessions.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <div className="max-w-md">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-lg text-amber-600">
            ◌
          </div>
          <h3 className="text-lg font-semibold text-slate-900">Aucune réponse en cours</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            Ouvrez le formulaire public dans un autre onglet (ou en navigation privée), commencez à
            répondre, puis revenez ici — la session partielle apparaîtra en temps réel.
          </p>
          <Link
            to={`/t/${formId}`}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Ouvrir le formulaire public
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3 overflow-auto pb-4">
      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {error}
        </div>
      )}
      <p className="text-sm text-slate-500">
        {sessions.length} session{sessions.length > 1 ? 's' : ''} active
        {sessions.length > 1 ? 's' : ''} · actualisation auto 15s
      </p>

      {sessions.map((session) => {
        const expanded = expandedId === session.sessionId
        const answeredCount = Object.values(session.answers).filter(
          (value) => value != null && String(value).trim() !== '',
        ).length
        return (
          <article
            key={session.sessionId}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                    En cours
                  </span>
                  <span className="text-sm font-semibold text-slate-900">
                    Étape {session.currentStep} sur {session.totalSteps}
                  </span>
                  <span className="text-xs text-slate-400">
                    {session.progressPercent.toLocaleString('fr-FR', {
                      maximumFractionDigits: 1,
                    })}
                    %
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Dernière activité : {formatActivity(session.updatedAt)}
                  {session.lastFieldLabel ? ` · « ${session.lastFieldLabel} »` : ''}
                </p>
                {session.respondentEmail?.trim() ? (
                  <p className="mt-1 truncate text-sm text-slate-500">
                    {session.respondentEmail.trim()}
                  </p>
                ) : null}
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all"
                    style={{ width: `${Math.min(100, session.progressPercent)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  {answeredCount} réponse{answeredCount > 1 ? 's' : ''} capturée
                  {answeredCount > 1 ? 's' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setExpandedId((current) =>
                    current === session.sessionId ? null : session.sessionId,
                  )
                }
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {expanded ? 'Masquer' : 'Voir les réponses'}
              </button>
            </div>

            {expanded && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                {fields.length === 0 ? (
                  <p className="text-sm text-slate-500">Aucun champ configuré.</p>
                ) : (
                  <dl className="grid gap-3 sm:grid-cols-2">
                    {fields.map((field) => (
                      <div
                        key={field.id}
                        className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                      >
                        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          {field.label}
                          {field.removed ? (
                            <span className="ml-1 font-normal normal-case text-slate-400">
                              (retiré)
                            </span>
                          ) : null}
                        </dt>
                        <dd className="mt-1 text-sm text-slate-800">
                          <AnswerDisplay
                            field={field}
                            value={answerValue(session, field.id)}
                          />
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                <p className="mt-3 truncate text-[11px] text-slate-400">
                  Session {session.sessionId}
                </p>
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}
