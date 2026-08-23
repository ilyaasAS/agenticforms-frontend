import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { useAuth } from '../../../auth/AuthContext'
import { useWorkspace } from '../../../workspace/WorkspaceContext'
import { InviteMemberModal } from '../../dashboard/workspace/InviteMemberModal'
import { calendarConnectedMembers, schedulingHostMembers } from './schedulingMembers'
import type { NativeSchedulingSetupResult, SchedulingMeetingType } from './schedulingMeta'
import {
  schedulingHostLabel,
  stringifyRoundRobinHosts,
  type RoundRobinHost,
} from './schedulingMeta'

export type { SchedulingMeetingType }

type NativeSchedulingSetupFlowProps = {
  onClose: () => void
  onComplete: (result: NativeSchedulingSetupResult) => void
}

const meetingTypes: {
  id: SchedulingMeetingType
  title: string
  description: string
  badge?: string
  icon: 'one' | 'group' | 'collective' | 'robin'
}[] = [
  {
    id: 'one-on-one',
    title: 'Tête-à-tête',
    description: 'Un hôte et un invité',
    badge: 'Le plus courant',
    icon: 'one',
  },
  {
    id: 'group',
    title: 'Réunion de groupe',
    description: 'Un hôte, plusieurs invités',
    icon: 'group',
  },
  {
    id: 'collective',
    title: 'Réunion collective',
    description: 'Plusieurs hôtes et un invité',
    icon: 'collective',
  },
  {
    id: 'round-robin',
    title: 'Round robin',
    description: 'Un hôte choisi parmi le groupe',
    icon: 'robin',
  },
]

const durations = ['15 mins', '30 mins', '45 mins', '60 mins', '90 mins']

function TypeIcon({ kind }: { kind: (typeof meetingTypes)[number]['icon'] }) {
  if (kind === 'group') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
        <circle cx="9" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="16" cy="9" r="2.2" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M4.5 18c.9-2.2 2.5-3.5 4.5-3.5S12.6 15.8 13.5 18M13 18c.6-1.6 1.7-2.5 3-2.5s2.4.9 3 2.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    )
  }
  if (kind === 'collective') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
        <path
          d="M7 14c2-2 4-3 5-3s3 1 5 3M8 10l-2 2 2 2M16 10l2 2-2 2"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }
  if (kind === 'robin') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
        <path
          d="M7 8a5 5 0 0 1 9-2M17 16a5 5 0 0 1-9 2"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path d="M15 4l1.5 2.5L19 8M9 20l-1.5-2.5L5 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="3" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M6 19c1.2-2.5 3.2-4 6-4s4.8 1.5 6 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

function Shell({
  title,
  subtitle,
  onBack,
  onClose,
  children,
  footer,
}: {
  title: string
  subtitle: string
  onBack?: () => void
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-start gap-3">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                aria-label="Retour"
                className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                ←
              </button>
            ) : (
              <span className="w-8" />
            )}
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
              <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer}
      </div>
    </div>
  )
}

export function NativeSchedulingSetupFlow({ onClose, onComplete }: NativeSchedulingSetupFlowProps) {
  const { user } = useAuth()
  const { members, isMembersLoading, refreshMembers } = useWorkspace()
  const [step, setStep] = useState<'type' | 'hosts' | 'config'>('type')
  const [meetingType, setMeetingType] = useState<SchedulingMeetingType | null>(null)
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('rdv')
  const [editingSlug, setEditingSlug] = useState(false)
  const [duration, setDuration] = useState('30 mins')
  const [location, setLocation] = useState('')
  const [showLocation, setShowLocation] = useState(false)
  const [organizerId, setOrganizerId] = useState('')
  const [additionalHostId, setAdditionalHostId] = useState('')
  const [roundRobinHostIds, setRoundRobinHostIds] = useState<string[]>([])
  const [inviteOpen, setInviteOpen] = useState(false)

  const hostMembers = useMemo(() => calendarConnectedMembers(members), [members])

  const defaultOrganizerId = useMemo(() => {
    const self = hostMembers.find((member) => member.userId === user?.id)
    if (self) return String(self.userId)
    return hostMembers[0] ? String(hostMembers[0].userId) : ''
  }, [hostMembers, user?.id])

  useEffect(() => {
    void refreshMembers().catch(() => undefined)
  }, [refreshMembers])

  useEffect(() => {
    if (!organizerId && defaultOrganizerId) {
      setOrganizerId(defaultOrganizerId)
    }
  }, [defaultOrganizerId, organizerId])

  const selectedMeta = useMemo(
    () => meetingTypes.find((item) => item.id === meetingType) ?? null,
    [meetingType],
  )

  const organizerMember = members.find((member) => String(member.userId) === organizerId)
  const organizerLabel = organizerMember
    ? schedulingHostLabel(organizerMember.fullName, organizerMember.email)
    : ''

  const extraHostMembers = schedulingHostMembers(hostMembers, {
    excludeUserId: organizerId ? Number(organizerId) : undefined,
  })

  function selectType(id: SchedulingMeetingType) {
    setMeetingType(id)
    setOrganizerId(defaultOrganizerId)
    setAdditionalHostId('')
    setRoundRobinHostIds([])
    if (id === 'one-on-one') {
      setTitle('')
      setSlug('rdv')
      setStep('config')
      return
    }
    if (id === 'group') {
      setTitle('')
      setSlug('webinar')
      setStep('config')
      return
    }
    setStep('hosts')
  }

  function finishSetup() {
    if (!meetingType || !selectedMeta) return
    const durationMinutes = duration.replace(' mins', '')
    const durationLabel = `${durationMinutes} minutes`
    const defaultTitle = `${durationMinutes} min meeting`
    const additionalMember = members.find((member) => String(member.userId) === additionalHostId)
    const roundRobinHosts: RoundRobinHost[] = roundRobinHostIds.map((userId) => {
      const member = members.find((item) => String(item.userId) === userId)
      return {
        userId,
        name: member ? schedulingHostLabel(member.fullName, member.email) : userId,
        priority: 0,
      }
    })

    onComplete({
      meetingType,
      eventName: title.trim() || defaultTitle,
      slug,
      durationLabel,
      location,
      locationType: location ? 'custom' : '',
      organizer: organizerLabel,
      organizerId,
      hosts: additionalMember
        ? schedulingHostLabel(additionalMember.fullName, additionalMember.email)
        : '',
      additionalHostId,
      roundRobinHosts: stringifyRoundRobinHosts(roundRobinHosts),
    })
  }

  function refreshMembersList() {
    void refreshMembers().catch(() => undefined)
  }

  if (step === 'config' && selectedMeta) {
    const firstName = organizerMember?.fullName?.split(/\s+/)[0] ?? 'moi'
    const placeholder =
      meetingType === 'group'
        ? `ex. Webinar avec ${firstName}`
        : `ex. Rendez-vous avec ${firstName}`

    return (
      <Shell
        title={selectedMeta.title}
        subtitle="Configurez votre événement de planification"
        onBack={() => {
          if (meetingType === 'collective' || meetingType === 'round-robin') {
            setStep('hosts')
          } else {
            setStep('type')
            setMeetingType(null)
          }
        }}
        onClose={onClose}
        footer={
          <div className="flex justify-end border-t border-slate-100 px-5 py-4">
            <button
              type="button"
              onClick={finishSetup}
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-black"
            >
              Créer →
            </button>
          </div>
        }
      >
        <label className="block text-sm font-semibold text-slate-900">Titre de la réunion</label>
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={placeholder}
          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-500"
        />

        <label className="mt-5 block text-sm font-semibold text-slate-900">Lien de planification</label>
        <div className="mt-2 flex overflow-hidden rounded-lg border border-slate-300">
          <div className="flex min-w-0 flex-1 items-center bg-slate-50 px-3 py-2.5 text-sm text-slate-500">
            <span className="truncate">https://agenticforms.app/</span>
            {editingSlug ? (
              <input
                autoFocus
                value={slug}
                onChange={(event) =>
                  setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                }
                onBlur={() => setEditingSlug(false)}
                className="ml-0.5 w-28 border-0 bg-transparent text-slate-800 outline-none"
              />
            ) : (
              <span className="text-slate-700">{slug}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setEditingSlug(true)}
            className="flex items-center gap-1.5 border-l border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ✎ Edit
          </button>
        </div>

        <label className="mt-5 block text-sm font-semibold text-slate-900">Durée de l’événement</label>
        <select
          value={duration}
          onChange={(event) => setDuration(event.target.value)}
          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none"
        >
          {durations.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        {showLocation ? (
          <div className="mt-5">
            <label className="block text-sm font-semibold text-slate-900">Lieu de la réunion</label>
            <input
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="ex. Google Meet, Zoom, Bureau…"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-500"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowLocation(true)}
            className="mt-5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            + Ajouter un lieu de réunion
          </button>
        )}
      </Shell>
    )
  }

  if (step === 'hosts' && selectedMeta && meetingType) {
    const isRoundRobin = meetingType === 'round-robin'
    const canContinue = isRoundRobin ? roundRobinHostIds.length > 0 : Boolean(additionalHostId)

    return (
      <>
        <Shell
          title={selectedMeta.title}
          subtitle="Sélectionnez un hôte de réunion"
          onBack={() => {
            setStep('type')
            setMeetingType(null)
          }}
          onClose={onClose}
          footer={
            <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-4">
              <button
                type="button"
                disabled={!canContinue}
                onClick={() => setStep('config')}
                className={`rounded-lg px-5 py-2.5 text-sm font-semibold ${
                  canContinue
                    ? 'bg-slate-900 text-white hover:bg-black'
                    : 'cursor-not-allowed bg-slate-300 text-white'
                }`}
              >
                {isRoundRobin ? 'Sélectionner les hôtes' : 'Continuer'}
              </button>
            </div>
          }
        >
          {isRoundRobin ? (
            <>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                Sélectionnez un ou plusieurs hôtes
                <button
                  type="button"
                  onClick={refreshMembersList}
                  aria-label="Actualiser les membres"
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <RefreshCw size={13} />
                </button>
              </label>
              <div className="relative mt-2">
                <div className="flex min-h-[44px] flex-wrap items-center gap-2 rounded-lg border border-slate-300 px-3 py-2">
                  {roundRobinHostIds.map((hostId) => {
                    const member = members.find((item) => String(item.userId) === hostId)
                    const label = member
                      ? schedulingHostLabel(member.fullName, member.email)
                      : hostId
                    return (
                      <button
                        key={hostId}
                        type="button"
                        onClick={() =>
                          setRoundRobinHostIds((current) => current.filter((item) => item !== hostId))
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-800"
                      >
                        {label}
                        <span aria-hidden="true">✕</span>
                      </button>
                    )
                  })}
                  {hostMembers.length === 0 ? (
                    <span className="text-sm text-slate-500">
                      {isMembersLoading
                        ? 'Chargement…'
                        : 'Aucun membre avec calendrier connecté.'}
                    </span>
                  ) : (
                    <select
                      value=""
                      onChange={(event) => {
                        const value = event.target.value
                        if (value && !roundRobinHostIds.includes(value)) {
                          setRoundRobinHostIds((current) => [...current, value])
                        }
                      }}
                      className="min-w-[140px] flex-1 border-0 bg-transparent py-1 text-sm text-slate-700 outline-none"
                    >
                      <option value="">
                        {roundRobinHostIds.length ? '' : 'Sélectionner des hôtes…'}
                      </option>
                      {hostMembers
                        .filter((member) => !roundRobinHostIds.includes(String(member.userId)))
                        .map((member) => (
                          <option key={member.userId} value={String(member.userId)}>
                            {schedulingHostLabel(member.fullName, member.email)}
                          </option>
                        ))}
                    </select>
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              <label className="block text-sm font-semibold text-slate-900">
                Qui organisera cette réunion ?
              </label>
              {hostMembers.length === 0 ? (
                <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500">
                  {isMembersLoading
                    ? 'Chargement…'
                    : 'Aucun membre avec Google Calendar connecté.'}
                </p>
              ) : (
                <select
                  value={organizerId}
                  onChange={(event) => {
                    setOrganizerId(event.target.value)
                    if (additionalHostId === event.target.value) {
                      setAdditionalHostId('')
                    }
                  }}
                  className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none"
                >
                  {hostMembers.map((member) => (
                    <option key={member.userId} value={String(member.userId)}>
                      {schedulingHostLabel(member.fullName, member.email)}
                    </option>
                  ))}
                </select>
              )}

              <label className="mt-5 flex items-center justify-between text-sm font-semibold text-slate-900">
                <span>Qui d’autre participera ?</span>
                <button
                  type="button"
                  onClick={refreshMembersList}
                  aria-label="Actualiser les membres"
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <RefreshCw size={13} />
                </button>
              </label>
              {extraHostMembers.length === 0 ? (
                <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500">
                  Aucun autre utilisateur avec calendrier connecté.
                </p>
              ) : (
                <select
                  value={additionalHostId}
                  onChange={(event) => setAdditionalHostId(event.target.value)}
                  className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none"
                >
                  <option value="">Sélectionner…</option>
                  {extraHostMembers.map((member) => (
                    <option key={member.userId} value={String(member.userId)}>
                      {schedulingHostLabel(member.fullName, member.email)}
                    </option>
                  ))}
                </select>
              )}
            </>
          )}

          <div className="mt-3 space-y-2">
            <p className="text-xs text-slate-500">
              Pour ajouter d’autres utilisateurs, invitez-les{' '}
              <Link to="/dashboard/team" className="underline hover:text-slate-700">
                ici
              </Link>{' '}
              et demandez-leur de connecter leur calendrier Google.
            </p>
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="text-sm font-medium text-[#2563eb] hover:underline"
            >
              + Inviter un membre
            </button>
          </div>
        </Shell>
        <InviteMemberModal
          open={inviteOpen}
          onClose={() => setInviteOpen(false)}
          onInvited={refreshMembersList}
        />
      </>
    )
  }

  return (
    <Shell
      title="Choisissez un type de réunion"
      subtitle="Planifiez des réunions sur votre Google Calendar"
      onClose={onClose}
    >
      <div className="space-y-3">
        {meetingTypes.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => selectType(option.id)}
            className="flex w-full items-center gap-4 rounded-xl border border-slate-200 px-4 py-4 text-left transition hover:border-slate-300 hover:bg-slate-50"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
              <TypeIcon kind={option.icon} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900">{option.title}</span>
              <span className="mt-0.5 block text-xs text-slate-500">{option.description}</span>
            </span>
            {option.badge ? (
              <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700">
                {option.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </Shell>
  )
}
