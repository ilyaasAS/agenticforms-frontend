import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { BarChart3, RefreshCw, Trash2, UserPlus, Users, X } from 'lucide-react'
import type { WorkspaceMember } from '../../../workspace/types'
import { InviteMemberModal } from '../../dashboard/workspace/InviteMemberModal'
import { LocationTypeSelect } from './LocationTypeSelect'
import { SettingsReferenceField } from '../logic/SettingsReferenceField'
import { calendarConnectedMembers, schedulingHostMembers } from './schedulingMembers'
import {
  HOST_PRIORITY_OPTIONS,
  hostPriorityLabel,
  parseRoundRobinHosts,
  schedulingHostLabel,
  stringifyRoundRobinHosts,
  type RoundRobinHost,
  type SchedulingMeta,
} from './schedulingMeta'

function InviteHint({ onInvite }: { onInvite?: () => void }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500">
        Pour ajouter d’autres utilisateurs, invitez-les{' '}
        <Link to="/dashboard/team" className="underline hover:text-slate-700">
          ici
        </Link>{' '}
        et demandez-leur de connecter leur calendrier Google.
      </p>
      {onInvite ? (
        <button
          type="button"
          onClick={onInvite}
          className="text-left text-sm font-medium text-[#2563eb] hover:underline"
        >
          + Inviter un membre
        </button>
      ) : null}
    </div>
  )
}

function MemberSelect({
  value,
  members,
  disabled,
  placeholder,
  emptyMessage,
  onChange,
}: {
  value: string
  members: WorkspaceMember[]
  disabled?: boolean
  placeholder?: string
  emptyMessage?: string
  onChange: (userId: string) => void
}) {
  if (!disabled && members.length === 0 && emptyMessage) {
    return (
      <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500">
        {emptyMessage}
      </p>
    )
  }

  return (
    <select
      value={value}
      disabled={disabled || members.length === 0}
      onChange={(event) => onChange(event.target.value)}
      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
    >
      {placeholder ? <option value="">{placeholder}</option> : null}
      {members.map((member) => (
        <option key={member.userId} value={String(member.userId)}>
          {schedulingHostLabel(member.fullName, member.email)}
        </option>
      ))}
    </select>
  )
}

function HostModal({
  title,
  members,
  initial,
  confirmLabel,
  onClose,
  onSave,
}: {
  title: string
  members: WorkspaceMember[]
  initial?: RoundRobinHost
  confirmLabel: string
  onClose: () => void
  onSave: (host: { userId: string; name: string; priority: number }) => void
}) {
  const [userId, setUserId] = useState(
    initial?.userId ?? (members[0] ? String(members[0].userId) : ''),
  )
  const [priority, setPriority] = useState(initial?.priority ?? 0)

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus size={16} className="text-slate-500" aria-hidden />
            <p className="text-sm font-semibold text-slate-900">{title}</p>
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
        {!initial ? (
          <label className="mb-4 block">
            <span className="mb-1.5 block text-sm font-medium text-slate-800">
              Hôte <span className="text-red-500">*</span>
            </span>
            <MemberSelect value={userId} members={members} onChange={setUserId} />
          </label>
        ) : null}
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-800">
            Priorité (facultatif)
          </span>
          <select
            value={priority}
            onChange={(event) => setPriority(Number(event.target.value))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
          >
            {HOST_PRIORITY_OPTIONS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <p className="mt-2 text-xs text-slate-500">
          Si plusieurs hôtes sont disponibles pour un créneau, ceux avec une priorité plus haute
          sont choisis en premier.
        </p>
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            disabled={!userId}
            onClick={() => {
              const member = members.find((item) => String(item.userId) === userId)
              onSave({
                userId,
                name: member ? schedulingHostLabel(member.fullName, member.email) : userId,
                priority,
              })
            }}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function CollectiveHostsSection({
  members,
  isMembersLoading,
  organizerLabel,
  selectedOrganizerId,
  additionalHostId,
  onChangeOrganizer,
  onChangeAdditionalHost,
  onRefreshMembers,
}: {
  members: WorkspaceMember[]
  isMembersLoading: boolean
  organizerLabel: string
  selectedOrganizerId: string
  additionalHostId: string
  onChangeOrganizer: (userId: string) => void
  onChangeAdditionalHost: (userId: string) => void
  onRefreshMembers: () => void
}) {
  const [inviteOpen, setInviteOpen] = useState(false)
  const hostMembers = calendarConnectedMembers(members)
  const extraMembers = schedulingHostMembers(hostMembers, {
    excludeUserId: selectedOrganizerId ? Number(selectedOrganizerId) : undefined,
  })

  return (
    <>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-slate-800">
          Organisateur de la réunion
        </span>
        <MemberSelect
          value={selectedOrganizerId}
          members={hostMembers}
          disabled={isMembersLoading}
          placeholder={isMembersLoading ? 'Chargement…' : organizerLabel || 'Sélectionner…'}
          emptyMessage="Aucun membre avec Google Calendar connecté."
          onChange={onChangeOrganizer}
        />
      </label>
      <label className="block">
        <span className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-800">
          Qui d’autre participera ?
          <button
            type="button"
            onClick={onRefreshMembers}
            aria-label="Actualiser les membres"
            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <RefreshCw size={13} />
          </button>
        </span>
        <MemberSelect
          value={additionalHostId}
          members={extraMembers}
          disabled={isMembersLoading}
          placeholder="Sélectionner…"
          emptyMessage="Aucun autre utilisateur avec calendrier connecté."
          onChange={onChangeAdditionalHost}
        />
      </label>
      <InviteHint onInvite={() => setInviteOpen(true)} />
      <InviteMemberModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onInvited={onRefreshMembers}
      />
    </>
  )
}

export function RoundRobinHostsSection({
  meta,
  members,
  organizerLabel,
  onChange,
  onRefreshMembers,
}: {
  meta: SchedulingMeta
  members: WorkspaceMember[]
  organizerLabel: string
  onChange: (patch: Partial<SchedulingMeta>) => void
  onRefreshMembers: () => void
}) {
  const hostMembers = calendarConnectedMembers(members)
  const hosts = parseRoundRobinHosts(meta.roundRobinHosts)
  const usedIds = new Set(hosts.map((host) => host.userId))
  const available = hostMembers.filter((member) => !usedIds.has(String(member.userId)))
  const [addOpen, setAddOpen] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [editHost, setEditHost] = useState<RoundRobinHost | null>(null)

  function saveHosts(next: RoundRobinHost[]) {
    onChange({ roundRobinHosts: stringifyRoundRobinHosts(next) })
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-800">Pool d’hôtes round robin</p>
        <button
          type="button"
          onClick={onRefreshMembers}
          aria-label="Actualiser les membres"
          className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <RefreshCw size={13} />
        </button>
      </div>

      {hosts.length > 0 ? (
        <ul className="space-y-2">
          {hosts.map((host) => (
            <li key={host.userId} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-sm text-slate-800">
                  {host.name || organizerLabel}
                </span>
                <button
                  type="button"
                  title={`Modifier la priorité — ${hostPriorityLabel(host.priority)}`}
                  onClick={() => setEditHost(host)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <BarChart3 size={14} />
                </button>
                <button
                  type="button"
                  aria-label="Retirer l’hôte"
                  onClick={() => saveHosts(hosts.filter((item) => item.userId !== host.userId))}
                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              {meta.locationScope === 'separate' ? (
                <div className="mt-2 space-y-2">
                  <LocationTypeSelect
                    hideLabel
                    value={host.locationType ?? ''}
                    onChange={(locationType) =>
                      saveHosts(
                        hosts.map((item) =>
                          item.userId === host.userId
                            ? {
                                ...item,
                                locationType,
                                location:
                                  locationType === 'custom' || locationType === 'in_person'
                                    ? item.location
                                    : '',
                              }
                            : item,
                        ),
                      )
                    }
                  />
                  {host.locationType === 'in_person' || host.locationType === 'custom' ? (
                    <SettingsReferenceField
                      label={host.locationType === 'in_person' ? 'Adresse' : 'Texte du lieu'}
                      value={host.location ?? ''}
                      onChange={(location) =>
                        saveHosts(
                          hosts.map((item) =>
                            item.userId === host.userId ? { ...item, location } : item,
                          ),
                        )
                      }
                      placeholder={
                        host.locationType === 'in_person'
                          ? 'ex. 123 rue de la Paix'
                          : 'Texte du lieu'
                      }
                      live
                    />
                  ) : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      <button
        type="button"
        onClick={() => setAddOpen(true)}
        disabled={available.length === 0}
        className="text-left text-sm font-medium text-[#2563eb] hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
      >
        + Ajouter un hôte
      </button>
      {available.length === 0 ? (
        <p className="text-xs text-slate-500">Aucun autre utilisateur avec calendrier connecté.</p>
      ) : null}
      <InviteHint onInvite={() => setInviteOpen(true)} />

      <div>
        <span className="mb-1.5 block text-sm font-medium text-slate-800">Lieu de réunion</span>
        <div className="mb-2 grid grid-cols-2 overflow-hidden rounded-lg border border-slate-200 text-sm">
          <button
            type="button"
            onClick={() => onChange({ locationScope: 'same' })}
            className={`px-3 py-2 ${
              meta.locationScope === 'same'
                ? 'bg-white font-medium text-slate-900 shadow-sm'
                : 'bg-slate-50 text-slate-500'
            }`}
          >
            Identique pour tous
          </button>
          <button
            type="button"
            onClick={() => onChange({ locationScope: 'separate' })}
            className={`px-3 py-2 ${
              meta.locationScope === 'separate'
                ? 'bg-white font-medium text-slate-900 shadow-sm'
                : 'bg-slate-50 text-slate-500'
            }`}
          >
            Lieux distincts
          </button>
        </div>
        {meta.locationScope === 'same' ? (
          <>
            <LocationTypeSelect
              hideLabel
              value={meta.locationType}
              onChange={(locationType) =>
                onChange({
                  locationType,
                  location:
                    locationType === 'custom' || locationType === 'in_person' ? meta.location : '',
                })
              }
            />
            {meta.locationType === 'in_person' ? (
              <div className="mt-2">
                <SettingsReferenceField
                  label="Adresse"
                  value={meta.location}
                  onChange={(value) => onChange({ location: value })}
                  placeholder="ex. 123 rue de la Paix"
                  live
                />
              </div>
            ) : null}
            {meta.locationType === 'custom' ? (
              <div className="mt-2">
                <SettingsReferenceField
                  label="Texte du lieu"
                  value={meta.location}
                  onChange={(value) => onChange({ location: value })}
                  placeholder="Texte du lieu"
                  live
                />
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {addOpen ? (
        <HostModal
          title="Ajouter un hôte round robin"
          members={available}
          confirmLabel="Ajouter l’hôte"
          onClose={() => setAddOpen(false)}
          onSave={(host) => {
            saveHosts([...hosts, host])
            setAddOpen(false)
          }}
        />
      ) : null}
      {editHost ? (
        <HostModal
          title={`Modifier l’hôte ${editHost.name}`}
          members={hostMembers}
          initial={editHost}
          confirmLabel="Confirmer"
          onClose={() => setEditHost(null)}
          onSave={(host) => {
            saveHosts(
              hosts.map((item) =>
                item.userId === editHost.userId ? { ...item, priority: host.priority } : item,
              ),
            )
            setEditHost(null)
          }}
        />
      ) : null}
      <InviteMemberModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onInvited={onRefreshMembers}
      />
    </>
  )
}

export function ParticipantsSectionIcon() {
  return <Users size={15} className="text-slate-400" aria-hidden />
}
