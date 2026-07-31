import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { toUserFacingErrorMessage } from '../../../api/client'
import { useFormEditor } from '../forms/FormEditorContext'
import { mockUser } from '../accountData'

export type SchedulingMeetingType = 'one-on-one' | 'group' | 'collective' | 'round-robin'

type SchedulingFlowProps = {
  onClose: () => void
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

const teammateOptions = [
  `${mockUser.firstName} ${mockUser.lastName.toUpperCase()}`,
  'Alex Martin',
  'Sarah Dupont',
  'Karim Benali',
]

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

export function SchedulingFlow({ onClose }: SchedulingFlowProps) {
  const navigate = useNavigate()
  const { createFormOnApi } = useFormEditor()

  const [step, setStep] = useState<'type' | 'hosts' | 'config'>('type')
  const [meetingType, setMeetingType] = useState<SchedulingMeetingType | null>(null)
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('rdv')
  const [editingSlug, setEditingSlug] = useState(false)
  const [duration, setDuration] = useState('30 mins')
  const [location, setLocation] = useState('')
  const [showLocation, setShowLocation] = useState(false)
  const [organizer, setOrganizer] = useState(teammateOptions[0])
  const [participant, setParticipant] = useState('')
  const [hosts, setHosts] = useState<string[]>([])

  const selectedMeta = useMemo(
    () => meetingTypes.find((item) => item.id === meetingType) ?? null,
    [meetingType],
  )

  function selectType(id: SchedulingMeetingType) {
    setMeetingType(id)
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

  function finishCreate() {
    if (!meetingType || !selectedMeta) return
    const durationMinutes = duration.replace(' mins', '')
    const durationLabel = `${durationMinutes} minutes`
    const defaultTitle = `${durationMinutes} min meeting`
    const meetingTitle = title.trim() || defaultTitle
    const timezone = 'Paris (GMT+02)'

    const pages = [
      {
        id: 'scheduling',
        type: 'scheduling' as const,
        title: 'Planification',
        description: `duration=${durationLabel}|tz=${timezone}|link=https://agenticforms.app/${slug}${
          location ? `|location=${location}` : ''
        }`,
        questions: [],
      },
      {
        id: 'ending',
        type: 'ending' as const,
        title: 'Confirmation',
        description: 'Votre rendez-vous est confirmé. Merci !',
        questions: [],
      },
    ]

    void createFormOnApi({
      title: meetingTitle,
      themeId: 'light',
      prompt_ia: `Planification ${selectedMeta.title} (${durationLabel})`,
      id_agent: 1,
      pages,
    })
      .then((form) => {
        onClose()
        navigate(`/dashboard/forms/${form.id_form}/edit?rename=1&agent=1`)
      })
      .catch((err) => {
        window.alert(toUserFacingErrorMessage(err))
      })
  }

  if (step === 'config' && selectedMeta) {
    const placeholder =
      meetingType === 'group'
        ? `ex. Webinar avec ${mockUser.firstName}`
        : `ex. Rendez-vous avec ${mockUser.firstName}`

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
              onClick={finishCreate}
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
    const canContinue = isRoundRobin ? hosts.length > 0 : Boolean(participant)

    return (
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
              <span className="flex h-4 w-4 items-center justify-center rounded-full border border-slate-300 text-[10px] text-slate-400">
                ?
              </span>
            </label>
            <div className="relative mt-2">
              <div className="flex min-h-[44px] flex-wrap items-center gap-2 rounded-lg border border-slate-300 px-3 py-2">
                {hosts.map((host) => (
                  <button
                    key={host}
                    type="button"
                    onClick={() => setHosts((current) => current.filter((item) => item !== host))}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-800"
                  >
                    {host}
                    <span aria-hidden="true">✕</span>
                  </button>
                ))}
                <select
                  value=""
                  onChange={(event) => {
                    const value = event.target.value
                    if (value && !hosts.includes(value)) {
                      setHosts((current) => [...current, value])
                    }
                  }}
                  className="min-w-[140px] flex-1 border-0 bg-transparent py-1 text-sm text-slate-700 outline-none"
                >
                  <option value="">{hosts.length ? '' : 'Sélectionner des hôtes...'}</option>
                  {teammateOptions
                    .filter((name) => !hosts.includes(name))
                    .map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          </>
        ) : (
          <>
            <label className="block text-sm font-semibold text-slate-900">
              Qui organisera cette réunion ?
            </label>
            <select
              value={organizer}
              onChange={(event) => setOrganizer(event.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none"
            >
              {teammateOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>

            <label className="mt-5 flex items-center justify-between text-sm font-semibold text-slate-900">
              Qui d’autre participera ?
              <span className="text-slate-400" aria-hidden="true">
                ↻
              </span>
            </label>
            <select
              value={participant}
              onChange={(event) => setParticipant(event.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none"
            >
              <option value="">Sélectionner...</option>
              {teammateOptions
                .filter((name) => name !== organizer)
                .map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
            </select>
          </>
        )}

        <p className="mt-3 text-xs text-slate-500">
          Pour ajouter d’autres utilisateurs, invitez-les{' '}
          <span className="underline">ici</span> et demandez-leur de connecter leur calendrier.
        </p>
      </Shell>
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
