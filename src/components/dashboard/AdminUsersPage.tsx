import { useCallback, useEffect, useState } from 'react'
import {
  createAdminUser,
  deleteAdminUser,
  listAdminUsers,
  updateAdminUser,
  type AdminUser,
} from '../../api/adminApi'
import { toUserFacingErrorMessage } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import { ConfirmActionModal } from '../ui/ConfirmActionModal'

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('fr-FR')
}

function roleLabel(role: string): string {
  return role === 'ROLE_ADMIN' ? 'Admin' : 'Utilisateur'
}

export function AdminUsersPage() {
  return <AdminUsersContent />
}

function AdminUsersContent() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [pendingDelete, setPendingDelete] = useState<AdminUser | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [role, setRole] = useState<'ROLE_USER' | 'ROLE_ADMIN'>('ROLE_USER')
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setUsers(await listAdminUsers())
    } catch (err) {
      setUsers([])
      setError(toUserFacingErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault()
    setCreating(true)
    setError(null)
    try {
      const created = await createAdminUser({
        email: email.trim(),
        password,
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        role,
      })
      setUsers((current) => [created, ...current.filter((item) => item.id !== created.id)])
      setEmail('')
      setPassword('')
      setFirstName('')
      setLastName('')
      setRole('ROLE_USER')
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setCreating(false)
    }
  }

  async function patch(id: number, payload: { role?: 'ROLE_USER' | 'ROLE_ADMIN'; blocked?: boolean }) {
    setBusyId(id)
    setError(null)
    try {
      const updated = await updateAdminUser(id, payload)
      setUsers((current) => current.map((item) => (item.id === id ? updated : item)))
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
      await deleteAdminUser(pendingDelete.id)
      setUsers((current) => current.filter((item) => item.id !== pendingDelete.id))
      setPendingDelete(null)
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <main className="flex-1 px-6 py-8 sm:px-10">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Utilisateurs</h1>
      <p className="mt-1 text-sm text-slate-500">
        Voir, créer, changer le rôle, bloquer ou supprimer un compte.
      </p>

      <form
        onSubmit={(event) => void handleCreate(event)}
        className="mt-6 grid gap-3 rounded-2xl border border-slate-200 p-5 sm:grid-cols-2 lg:grid-cols-6"
      >
        <input
          required
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="E-mail"
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
        />
        <input
          required
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Mot de passe (16 car., 1 maj, 1 chiffre)"
          minLength={16}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
        />
        <input
          type="text"
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
          placeholder="Prénom (optionnel)"
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
        />
        <input
          type="text"
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
          placeholder="Nom (optionnel)"
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
        />
        <select
          value={role}
          onChange={(event) => setRole(event.target.value as 'ROLE_USER' | 'ROLE_ADMIN')}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563eb]"
        >
          <option value="ROLE_USER">Utilisateur</option>
          <option value="ROLE_ADMIN">Admin</option>
        </select>
        <button
          type="submit"
          disabled={creating}
          className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {creating ? 'Création…' : 'Créer'}
        </button>
      </form>

      {error ? (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="mt-8 text-sm text-slate-500">Chargement…</p>
      ) : users.length === 0 ? (
        <p className="mt-8 text-sm text-slate-500">Aucun utilisateur.</p>
      ) : (
        <ul className="mt-8 space-y-4">
          {users.map((item) => {
            const isSelf = me?.id === item.id
            return (
              <li key={item.id} className="rounded-2xl border border-slate-200 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.fullName || item.email}
                      {isSelf ? ' (vous)' : ''}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">{item.email}</p>
                    <p className="mt-1 text-xs text-slate-400">{formatDate(item.createdAt)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                      {roleLabel(item.role)}
                    </span>
                    {item.blocked ? (
                      <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700">
                        Bloqué
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId === item.id || isSelf}
                    onClick={() =>
                      void patch(item.id, {
                        role: item.role === 'ROLE_ADMIN' ? 'ROLE_USER' : 'ROLE_ADMIN',
                      })
                    }
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    {item.role === 'ROLE_ADMIN' ? 'Passer utilisateur' : 'Passer admin'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === item.id || isSelf}
                    onClick={() => void patch(item.id, { blocked: !item.blocked })}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    {item.blocked ? 'Débloquer' : 'Bloquer'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === item.id || isSelf}
                    onClick={() => setPendingDelete(item)}
                    className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                  >
                    Supprimer
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {pendingDelete ? (
        <ConfirmActionModal
          title="Supprimer ce compte ?"
          message={`${pendingDelete.email} et ses espaces (s’il en est propriétaire) seront supprimés.`}
          confirmLabel="Supprimer"
          busy={busyId === pendingDelete.id}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setPendingDelete(null)}
        />
      ) : null}
    </main>
  )
}
