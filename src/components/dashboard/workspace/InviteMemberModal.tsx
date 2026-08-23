import { useState } from 'react'
import { createPortal } from 'react-dom'
import { UserPlus, X } from 'lucide-react'
import { toUserFacingErrorMessage } from '../../../api/client'
import { useWorkspace } from '../../../workspace/WorkspaceContext'
import { workspaceRoleLabel, type WorkspaceRole } from '../../../workspace/types'

type InviteMemberModalProps = {
  open: boolean
  onClose: () => void
  onInvited?: () => void
}

export function InviteMemberModal({ open, onClose, onInvited }: InviteMemberModalProps) {
  const { addMember, canManageMembers } = useWorkspace()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<WorkspaceRole>('MEMBER')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!open) return null

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) {
      setError('L’e-mail est requis.')
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      await addMember(trimmed, role)
      setEmail('')
      setRole('MEMBER')
      onInvited?.()
      onClose()
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4">
      <div
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-member-title"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus size={16} className="text-slate-500" aria-hidden />
            <p id="invite-member-title" className="text-sm font-semibold text-slate-900">
              Inviter un membre
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={16} />
          </button>
        </div>

        {!canManageMembers ? (
          <p className="text-sm text-slate-500">
            Seuls les administrateurs peuvent inviter des membres. Demandez à un administrateur de
            l’espace de travail.
          </p>
        ) : (
          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-800">E-mail</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="collaborateur@exemple.com"
                autoFocus
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-800">Rôle</span>
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as WorkspaceRole)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
              >
                <option value="MEMBER">{workspaceRoleLabel('MEMBER')}</option>
                <option value="ADMIN">{workspaceRoleLabel('ADMIN')}</option>
              </select>
            </label>
            <p className="text-xs text-slate-500">
              La personne doit déjà avoir un compte AgenticForm. Une fois ajoutée, demandez-lui de
              connecter Google Calendar pour apparaître comme hôte de planification.
            </p>
            {error ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {error}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black disabled:opacity-60"
              >
                {isSubmitting ? 'Invitation…' : 'Inviter'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  )
}
