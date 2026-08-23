import { useState } from 'react'
import { useAuth } from '../../../auth/AuthContext'
import { toUserFacingErrorMessage } from '../../../api/client'
import { useWorkspace } from '../../../workspace/WorkspaceContext'
import { workspaceRoleLabel, type WorkspaceRole } from '../../../workspace/types'
import { ConfirmActionModal } from '../../ui/ConfirmActionModal'

function SectionCard({
  title,
  description,
  id,
  children,
}: {
  title: string
  description?: string
  id?: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className="rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

export function WorkspaceMembersSection() {
  const { user } = useAuth()
  const {
    members,
    canManageMembers,
    isMembersLoading,
    addMember,
    updateMemberRole,
    removeMember,
    error: contextError,
  } = useWorkspace()

  const [email, setEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>('MEMBER')
  const [localError, setLocalError] = useState<string | null>(null)
  const [isInviting, setIsInviting] = useState(false)
  const [removeTarget, setRemoveTarget] = useState<{
    userId: number
    isSelf: boolean
    label: string
  } | null>(null)
  const [isRemoving, setIsRemoving] = useState(false)

  async function handleInvite(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) {
      setLocalError('L’e-mail est requis.')
      return
    }
    setIsInviting(true)
    setLocalError(null)
    try {
      await addMember(trimmed, inviteRole)
      setEmail('')
      setInviteRole('MEMBER')
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    } finally {
      setIsInviting(false)
    }
  }

  async function handleRoleChange(userId: number, role: WorkspaceRole) {
    setLocalError(null)
    try {
      await updateMemberRole(userId, role)
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    }
  }

  function requestRemove(userId: number, isSelf: boolean, label: string) {
    setRemoveTarget({ userId, isSelf, label })
  }

  async function confirmRemove() {
    if (!removeTarget) return
    setLocalError(null)
    setIsRemoving(true)
    try {
      await removeMember(removeTarget.userId)
      setRemoveTarget(null)
    } catch (err) {
      setLocalError(toUserFacingErrorMessage(err))
    } finally {
      setIsRemoving(false)
    }
  }

  const displayError = localError ?? contextError

  return (
    <SectionCard
      id="membres"
      title="Membres"
      description="Gérez les personnes qui ont accès à cet espace de travail."
    >
      <p className="mb-4 text-sm text-slate-600">
        Pour la gestion complète de l’équipe (recherche, calendriers connectés, invitations), consultez la{' '}
        <a href="/dashboard/team" className="font-medium text-[#2563eb] underline hover:text-blue-700">
          page Équipe
        </a>
        .
      </p>
      {displayError && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {displayError}
        </p>
      )}

      {canManageMembers && (
        <form onSubmit={handleInvite} className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Inviter par e-mail</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="collaborateur@exemple.com"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
            />
          </label>
          <label className="sm:w-40">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Rôle</span>
            <select
              value={inviteRole}
              onChange={(event) => setInviteRole(event.target.value as WorkspaceRole)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
            >
              <option value="MEMBER">Membre</option>
              <option value="ADMIN">Administrateur</option>
            </select>
          </label>
          <button
            type="submit"
            disabled={isInviting}
            className="rounded-xl bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {isInviting ? 'Invitation…' : 'Inviter'}
          </button>
        </form>
      )}

      {isMembersLoading ? (
        <p className="text-sm text-slate-500">Chargement des membres…</p>
      ) : members.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun membre pour cet espace.</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
          {members.map((member) => {
            const isSelf = user?.id === member.userId
            const canEditRole = canManageMembers && member.role !== 'OWNER' && !isSelf
            const canRemove = (canManageMembers && member.role !== 'OWNER') || isSelf

            return (
              <li
                key={member.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {member.fullName || member.email}
                    {isSelf && (
                      <span className="ml-2 text-xs font-normal text-slate-400">(vous)</span>
                    )}
                  </p>
                  {member.fullName && (
                    <p className="truncate text-xs text-slate-500">{member.email}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canEditRole ? (
                    <select
                      value={member.role}
                      onChange={(event) =>
                        handleRoleChange(member.userId, event.target.value as WorkspaceRole)
                      }
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
                    >
                      <option value="MEMBER">Membre</option>
                      <option value="ADMIN">Administrateur</option>
                    </select>
                  ) : (
                    <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                      {workspaceRoleLabel(member.role)}
                    </span>
                  )}

                  {canRemove && (
                    <button
                      type="button"
                      onClick={() =>
                        requestRemove(
                          member.userId,
                          isSelf,
                          member.fullName || member.email,
                        )
                      }
                      className="rounded-lg px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
                    >
                      {isSelf ? 'Quitter' : 'Retirer'}
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {removeTarget ? (
        <ConfirmActionModal
          title={
            removeTarget.isSelf
              ? 'Quitter cet espace'
              : `Retirer « ${removeTarget.label} »`
          }
          message={
            removeTarget.isSelf
              ? 'Vous n’aurez plus accès à cet espace de travail ni à ses formulaires.'
              : 'Ce membre n’aura plus accès à cet espace de travail.'
          }
          busy={isRemoving}
          busyLabel={removeTarget.isSelf ? 'Départ…' : 'Retrait…'}
          error={localError}
          onCancel={() => {
            setRemoveTarget(null)
            setLocalError(null)
          }}
          onConfirm={() => void confirmRemove()}
        />
      ) : null}
    </SectionCard>
  )
}
