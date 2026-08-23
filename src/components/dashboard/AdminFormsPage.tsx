import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  deleteAdminForm,
  listAdminForms,
  setAdminFormBlocked,
  type AdminForm,
} from '../../api/adminApi'
import { toUserFacingErrorMessage } from '../../api/client'
import { ConfirmActionModal } from '../ui/ConfirmActionModal'

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('fr-FR')
}

export function AdminFormsPage() {
  return <AdminFormsContent />
}

function AdminFormsContent() {
  const [forms, setForms] = useState<AdminForm[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [pendingDelete, setPendingDelete] = useState<AdminForm | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setForms(await listAdminForms())
    } catch (err) {
      setForms([])
      setError(toUserFacingErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function toggleBlock(form: AdminForm) {
    setBusyId(form.id)
    setError(null)
    setSuccess(null)
    try {
      const updated = await setAdminFormBlocked(form.id, !form.blocked)
      setForms((current) => current.map((item) => (item.id === form.id ? updated : item)))
      setSuccess(
        updated.blocked
          ? 'Lien public bloqué — le propriétaire garde accès au formulaire.'
          : 'Lien public débloqué.',
      )
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    setBusyId(pendingDelete.id)
    setError(null)
    try {
      await deleteAdminForm(pendingDelete.id)
      setForms((current) => current.filter((item) => item.id !== pendingDelete.id))
      setPendingDelete(null)
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <main className="flex-1 px-6 py-8 sm:px-10">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Formulaires</h1>
      <p className="mt-1 text-sm text-slate-500">
        Tous les formulaires de la plateforme — voir, bloquer le lien public, supprimer.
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
      ) : forms.length === 0 ? (
        <p className="mt-8 text-sm text-slate-500">Aucun formulaire.</p>
      ) : (
        <ul className="mt-8 space-y-4">
          {forms.map((form) => (
            <li key={form.id} className="rounded-2xl border border-slate-200 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{form.title}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {form.ownerEmail ?? 'Auteur inconnu'}
                    {form.workspaceName ? ` · ${form.workspaceName}` : ''}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{formatDate(form.updatedAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                    {form.status}
                  </span>
                  {form.blocked ? (
                    <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700">
                      Lien public bloqué
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {form.workspaceId ? (
                  <Link
                    to={`/dashboard/forms/${form.id}/edit?workspaceId=${form.workspaceId}`}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-white transition hover:bg-slate-800"
                  >
                    Voir
                  </Link>
                ) : null}
                <button
                  type="button"
                  disabled={busyId === form.id}
                  onClick={() => void toggleBlock(form)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  {form.blocked ? 'Débloquer le lien' : 'Bloquer le lien public'}
                </button>
                <button
                  type="button"
                  disabled={busyId === form.id}
                  onClick={() => setPendingDelete(form)}
                  className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                >
                  Supprimer
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {pendingDelete ? (
        <ConfirmActionModal
          title="Supprimer ce formulaire ?"
          message={`« ${pendingDelete.title} » sera définitivement supprimé.`}
          confirmLabel="Supprimer"
          busy={busyId === pendingDelete.id}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setPendingDelete(null)}
        />
      ) : null}
    </main>
  )
}
