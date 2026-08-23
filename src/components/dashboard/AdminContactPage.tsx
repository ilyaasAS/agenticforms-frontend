import { useCallback, useEffect, useState } from 'react'
import {
  listContactMessages,
  replyToContactMessage,
  updateContactMessageStatus,
  type ContactMessage,
} from '../../api/contactApi'
import { toUserFacingErrorMessage } from '../../api/client'
import { DashboardLayout } from './DashboardLayout'

function statusLabel(status: string): string {
  if (status === 'READ') return 'Lu'
  if (status === 'ARCHIVED') return 'Archivé'
  return 'Nouveau'
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('fr-FR')
}

export function AdminContactPage() {
  return (
    <DashboardLayout>
      <AdminContactContent />
    </DashboardLayout>
  )
}

function AdminContactContent() {
  const [messages, setMessages] = useState<ContactMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [replyingId, setReplyingId] = useState<string | null>(null)
  const [replyBody, setReplyBody] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setMessages(await listContactMessages())
    } catch (err) {
      setMessages([])
      setError(toUserFacingErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function patchStatus(id: string, status: 'READ' | 'ARCHIVED') {
    setBusyId(id)
    setError(null)
    setSuccess(null)
    try {
      const updated = await updateContactMessageStatus(id, status)
      setMessages((current) => current.map((item) => (item.id === id ? updated : item)))
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  async function sendReply(id: string) {
    const body = replyBody.trim()
    if (!body) {
      setError('Écrivez une réponse avant d’envoyer.')
      return
    }
    setBusyId(id)
    setError(null)
    setSuccess(null)
    try {
      const updated = await replyToContactMessage(id, body)
      setMessages((current) => current.map((item) => (item.id === id ? updated : item)))
      setReplyingId(null)
      setReplyBody('')
      setSuccess('Réponse envoyée. En local, ouvrez Mailpit (http://localhost:8025) pour la voir.')
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <main className="flex-1 px-6 py-8 sm:px-10">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Messages contact</h1>
      <p className="mt-1 text-sm text-slate-500">
        Inbox MongoDB (<code className="text-slate-700">contact_messages</code>) — lecture, réponse et archivage.
      </p>

      {error ? (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {success}
        </p>
      ) : null}

      {loading ? (
        <p className="mt-8 text-sm text-slate-500">Chargement…</p>
      ) : messages.length === 0 ? (
        <p className="mt-8 text-sm text-slate-500">Aucun message pour le moment.</p>
      ) : (
        <ul className="mt-8 space-y-4">
          {messages.map((item) => (
            <li key={item.id} className="rounded-2xl border border-slate-200 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.subject}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {item.name} · {item.email}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{formatDate(item.createdAt)}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {statusLabel(item.status)}
                </span>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{item.message}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => {
                    setReplyingId((current) => (current === item.id ? null : item.id))
                    setReplyBody('')
                    setError(null)
                    setSuccess(null)
                  }}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Répondre
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id || item.status === 'READ'}
                  onClick={() => void patchStatus(item.id, 'READ')}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Marquer lu
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id || item.status === 'ARCHIVED'}
                  onClick={() => void patchStatus(item.id, 'ARCHIVED')}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Archiver
                </button>
              </div>
              {replyingId === item.id ? (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-slate-700" htmlFor={`reply-${item.id}`}>
                    Réponse à {item.name}
                  </label>
                  <textarea
                    id={`reply-${item.id}`}
                    rows={5}
                    value={replyBody}
                    onChange={(event) => setReplyBody(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
                    placeholder="Écrivez votre réponse…"
                  />
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void sendReply(item.id)}
                      className="rounded-lg bg-[#2563eb] px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
                    >
                      Envoyer
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => {
                        setReplyingId(null)
                        setReplyBody('')
                      }}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700"
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
