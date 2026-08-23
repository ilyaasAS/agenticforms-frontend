import { useMemo, useState } from 'react'
import { Mail, Search, UserPlus, Users } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { toUserFacingErrorMessage } from '../../api/client'
import { useWorkspace } from '../../workspace/WorkspaceContext'
import { workspaceRoleLabel, type WorkspaceRole } from '../../workspace/types'
import { DashboardLayout } from './DashboardLayout'
import { ConfirmActionModal } from '../ui/ConfirmActionModal'
import { InviteMemberModal } from './workspace/InviteMemberModal'

type TeamTab = 'members' | 'invites'

function roleBadgeClass(role: WorkspaceRole): string {
  switch (role) {
    case 'OWNER':
      return 'bg-violet-100 text-violet-700'
    case 'ADMIN':
      return 'bg-blue-100 text-blue-700'
    default:
      return 'bg-slate-100 text-slate-600'
  }
}

export function TeamMembersPage() {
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

  const [tab, setTab] = useState<TeamTab>('members')
  const [search, setSearch] = useState('')
  const [inviteOpen, setInviteOpen] = useState(false)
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

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return members
    return members.filter((member) => {
      const name = (member.fullName ?? '').toLowerCase()
      const emailValue = member.email.toLowerCase()
      return name.includes(query) || emailValue.includes(query)
    })
  }, [members, search])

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
      setTab('members')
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
    <DashboardLayout>
      <main className="flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-5xl">
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Membres de l’équipe</h1>
          <p className="mt-2 text-sm text-slate-500">
            Gérez les membres, les accès et invitez des collaborateurs pour la planification native.
          </p>

          <div className="mt-6 inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setTab('members')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                tab === 'members'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Users size={15} aria-hidden />
              Membres
            </button>
            <button
              type="button"
              onClick={() => setTab('invites')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                tab === 'invites'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <UserPlus size={15} aria-hidden />
              Invitations
            </button>
          </div>

          {displayError ? (
            <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {displayError}
            </p>
          ) : null}

          {tab === 'members' ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                <label className="relative block min-w-0 flex-1">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    aria-hidden
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Rechercher…"
                    className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-400"
                  />
                </label>
                {canManageMembers ? (
                  <button
                    type="button"
                    onClick={() => setInviteOpen(true)}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-black"
                  >
                    <UserPlus size={15} aria-hidden />
                    Inviter
                  </button>
                ) : null}
              </div>

              {isMembersLoading ? (
                <p className="p-6 text-sm text-slate-500">Chargement des membres…</p>
              ) : filteredMembers.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">Aucun membre trouvé.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-medium">Nom</th>
                        <th className="px-4 py-3 font-medium">E-mail</th>
                        <th className="px-4 py-3 font-medium">Rôle</th>
                        <th className="px-4 py-3 font-medium">Calendrier</th>
                        <th className="px-4 py-3 font-medium" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredMembers.map((member) => {
                        const isSelf = user?.id === member.userId
                        const canEditRole = canManageMembers && member.role !== 'OWNER' && !isSelf
                        const canRemove = (canManageMembers && member.role !== 'OWNER') || isSelf

                        return (
                          <tr key={member.id} className="hover:bg-slate-50/60">
                            <td className="px-4 py-3">
                              <p className="font-medium text-slate-900">
                                {member.fullName || member.email}
                                {isSelf ? (
                                  <span className="ml-2 text-xs font-normal text-slate-400">
                                    (vous)
                                  </span>
                                ) : null}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-slate-600">{member.email}</td>
                            <td className="px-4 py-3">
                              {canEditRole ? (
                                <select
                                  value={member.role}
                                  onChange={(event) =>
                                    void handleRoleChange(
                                      member.userId,
                                      event.target.value as WorkspaceRole,
                                    )
                                  }
                                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none"
                                >
                                  <option value="MEMBER">Membre</option>
                                  <option value="ADMIN">Administrateur</option>
                                </select>
                              ) : (
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${roleBadgeClass(member.role)}`}
                                >
                                  {workspaceRoleLabel(member.role)}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              {member.calendarConnected ? (
                                <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                                  Connecté
                                </span>
                              ) : (
                                <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                                  Non connecté
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {canRemove ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRemoveTarget({
                                      userId: member.userId,
                                      isSelf,
                                      label: member.fullName || member.email,
                                    })
                                  }
                                  className="text-xs font-medium text-red-600 hover:underline"
                                >
                                  {isSelf ? 'Quitter' : 'Retirer'}
                                </button>
                              ) : null}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
              {canManageMembers ? (
                <form onSubmit={(event) => void handleInvite(event)} className="mx-auto max-w-lg">
                  <div className="mb-6 flex items-center justify-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <Mail size={28} aria-hidden />
                    </span>
                  </div>
                  <h2 className="text-center text-lg font-semibold text-slate-900">
                    Inviter un collaborateur
                  </h2>
                  <p className="mt-2 text-center text-sm text-slate-500">
                    La personne doit déjà avoir un compte AgenticForm. Une fois ajoutée, demandez-lui
                    de connecter Google Calendar pour apparaître comme hôte de planification.
                  </p>
                  <label className="mt-6 block">
                    <span className="mb-1.5 block text-sm font-medium text-slate-700">E-mail</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="collaborateur@exemple.com"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
                    />
                  </label>
                  <label className="mt-4 block">
                    <span className="mb-1.5 block text-sm font-medium text-slate-700">Rôle</span>
                    <select
                      value={inviteRole}
                      onChange={(event) => setInviteRole(event.target.value as WorkspaceRole)}
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
                    >
                      <option value="MEMBER">Membre</option>
                      <option value="ADMIN">Administrateur</option>
                    </select>
                  </label>
                  <button
                    type="submit"
                    disabled={isInviting}
                    className="mt-6 w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-black disabled:opacity-60"
                  >
                    {isInviting ? 'Invitation…' : '+ Inviter'}
                  </button>
                </form>
              ) : (
                <p className="text-center text-sm text-slate-500">
                  Seuls les administrateurs peuvent inviter des membres.
                </p>
              )}
            </div>
          )}
        </div>
      </main>

      <InviteMemberModal open={inviteOpen} onClose={() => setInviteOpen(false)} />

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
    </DashboardLayout>
  )
}
