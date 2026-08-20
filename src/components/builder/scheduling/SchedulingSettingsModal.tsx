import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Calendar,
  ChevronDown,
  Copy,
  Hexagon,
  Lock,
  MoreHorizontal,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import {
  disconnectGoogleCalendar,
  getGoogleCalendarStatus,
  googleCalendarOAuthErrorMessage,
  listGoogleCalendars,
  startGoogleCalendarOAuth,
  type GoogleCalendarItem,
} from '../../../api/googleCalendarApi'
import { LocationTypeIcon } from './LocationTypeSelect'
import {
  SCHEDULING_TIMEZONES,
  formatTimezoneOption,
  type SchedulingMeta,
} from './schedulingMeta'
import {
  WEEK_DAYS,
  cloneSchedule,
  parseAvailabilitySchedules,
  stringifyAvailabilitySchedules,
  type AvailabilitySchedule,
  type WeekDayId,
} from './schedulingAvailability'

export type SchedulingSettingsTab = 'availability' | 'calendars' | 'apps'

type SchedulingSettingsModalProps = {
  open: boolean
  initialTab: SchedulingSettingsTab
  meta: SchedulingMeta
  userEmail: string
  onClose: () => void
  onChange: (patch: Partial<SchedulingMeta>) => void
}

const TIME_OPTIONS = Array.from({ length: 24 * 4 }, (_, index) => {
  const hours = Math.floor(index / 4)
  const minutes = (index % 4) * 15
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
})

function GoogleCalendarLogo({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect x="2" y="6" width="28" height="24" rx="3" fill="#fff" stroke="#1A73E8" strokeWidth="2" />
      <path fill="#1A73E8" d="M2 6h28v7H2z" />
      <rect x="7" y="2" width="3" height="7" rx="1" fill="#EA4335" />
      <rect x="22" y="2" width="3" height="7" rx="1" fill="#FBBC04" />
      <text x="16" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1A73E8">
        31
      </text>
    </svg>
  )
}

function Toggle({
  checked,
  onChange,
  disabled = false,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 rounded-full transition ${
        checked ? 'bg-slate-900' : 'bg-slate-200'
      } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
    >
      <span
        className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition"
        style={{ left: checked ? 18 : 2 }}
      />
    </button>
  )
}

export function SchedulingSettingsModal({
  open,
  initialTab,
  meta,
  userEmail,
  onClose,
  onChange,
}: SchedulingSettingsModalProps) {
  const [tab, setTab] = useState<SchedulingSettingsTab>(initialTab)
  const [editing, setEditing] = useState<AvailabilitySchedule | null>(null)
  const [connectOpen, setConnectOpen] = useState(false)
  const [calendarMenuOpen, setCalendarMenuOpen] = useState(false)
  const [oauthBusy, setOauthBusy] = useState(false)
  const [oauthError, setOauthError] = useState<string | null>(null)
  const [calendars, setCalendars] = useState<GoogleCalendarItem[]>([])
  const connectRef = useRef<HTMLDivElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const schedules = useMemo(
    () => parseAvailabilitySchedules(meta.availabilitySchedules),
    [meta.availabilitySchedules],
  )
  const connected = meta.calendarConnected && Boolean(meta.calendarEmail || userEmail)
  const disconnected = Boolean(meta.calendarEmail) && !meta.calendarConnected
  const calendarEmail = meta.calendarEmail || userEmail
  const destination = meta.destinationCalendar || calendarEmail
  const conflictIds = meta.conflictCalendars
    ? meta.conflictCalendars.split(',').filter(Boolean)
    : connected
      ? [calendarEmail]
      : []

  useEffect(() => {
    if (!open) return
    setTab(initialTab)
    setEditing(null)
    setConnectOpen(false)
    setCalendarMenuOpen(false)
    setOauthError(null)
  }, [open, initialTab])

  useEffect(() => {
    if (!open || tab !== 'calendars') return
    let cancelled = false
    void getGoogleCalendarStatus()
      .then((status) => {
        if (cancelled || !status.connected) return
        return listGoogleCalendars().then((payload) => {
          if (!cancelled) setCalendars(payload.calendars ?? [])
        })
      })
      .catch(() => {
        if (!cancelled) setCalendars([])
      })
    return () => {
      cancelled = true
    }
  }, [open, tab, meta.calendarConnected])

  useEffect(() => {
    if (!connectOpen && !calendarMenuOpen) return
    function onDoc(event: MouseEvent) {
      const target = event.target as Node
      if (!connectRef.current?.contains(target)) setConnectOpen(false)
      if (!menuRef.current?.contains(target)) setCalendarMenuOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [connectOpen, calendarMenuOpen])

  function persistSchedules(next: AvailabilitySchedule[], selectedId?: string) {
    const patch: Partial<SchedulingMeta> = {
      availabilitySchedules: stringifyAvailabilitySchedules(next),
    }
    if (selectedId) patch.availabilitySchedule = selectedId
    else if (!next.some((item) => item.id === meta.availabilitySchedule)) {
      patch.availabilitySchedule = next.find((item) => item.isDefault)?.id ?? next[0]?.id
    }
    onChange(patch)
  }

  async function connectGoogle(switchAccount = false) {
    setOauthBusy(true)
    setOauthError(null)
    const result = await startGoogleCalendarOAuth({ switchAccount })
    if (!result.ok) {
      if (result.error !== 'cancelled') {
        setOauthError(googleCalendarOAuthErrorMessage(result.error))
      }
      setOauthBusy(false)
      setConnectOpen(false)
      return
    }
    try {
      const status = await getGoogleCalendarStatus()
      const payload = status.connected ? await listGoogleCalendars() : { calendars: [] as GoogleCalendarItem[] }
      const primary = payload.calendars.find((item) => item.primary) ?? payload.calendars[0]
      setCalendars(payload.calendars)
      onChange({
        calendarConnected: status.connected,
        calendarEmail: status.email ?? userEmail,
        destinationCalendar: primary?.id ?? status.email ?? userEmail,
        conflictCalendars: primary?.id ?? status.email ?? userEmail,
      })
    } catch {
      setOauthError(googleCalendarOAuthErrorMessage('oauth_failed'))
    } finally {
      setOauthBusy(false)
      setConnectOpen(false)
    }
  }

  async function disconnectCalendar(remove = false) {
    setCalendarMenuOpen(false)
    try {
      await disconnectGoogleCalendar()
    } catch {
      // meta cleanup below even if API fails
    }
    if (remove) {
      onChange({
        calendarConnected: false,
        calendarEmail: '',
        destinationCalendar: '',
        conflictCalendars: '',
      })
      setCalendars([])
    } else {
      onChange({ calendarConnected: false })
    }
  }

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="scheduling-settings-title"
        className="flex h-[min(740px,90vh)] w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <aside className="w-[220px] shrink-0 border-r border-slate-200 bg-slate-50 p-4">
          <h2 id="scheduling-settings-title" className="px-2 text-sm font-semibold text-slate-800">
            Paramètres de planification
          </h2>
          <nav className="mt-3 space-y-0.5">
            {(
              [
                { id: 'availability', label: 'Disponibilité', icon: SlidersHorizontal },
                { id: 'calendars', label: 'Calendriers', icon: Calendar },
                { id: 'apps', label: 'Apps', icon: Hexagon },
              ] as const
            ).map((item) => {
              const Icon = item.icon
              const active = tab === item.id && !editing
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id)
                    setEditing(null)
                  }}
                  className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm ${
                    active ? 'bg-white font-medium text-slate-900 shadow-sm' : 'text-slate-600 hover:bg-white/70'
                  }`}
                >
                  <Icon size={15} className="text-slate-400" aria-hidden />
                  {item.label}
                </button>
              )
            })}
          </nav>
        </aside>

        <div className="relative min-w-0 flex-1 overflow-y-auto p-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={16} />
          </button>

          {editing ? (
            <WorkingHoursEditor
              schedule={editing}
              onCancel={() => setEditing(null)}
              onSave={(next) => {
                const updated = schedules.map((item) => {
                  if (item.id === next.id) return next
                  return next.isDefault ? { ...item, isDefault: false } : item
                })
                persistSchedules(updated, next.id)
                setEditing(null)
              }}
            />
          ) : null}

          {!editing && tab === 'availability' ? (
            <div>
              <div className="flex items-start justify-between gap-3 pr-8">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Disponibilité</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Gérez les horaires utilisés par vos liens de planification.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const source = schedules.find((item) => item.isDefault) ?? schedules[0]
                    const created = cloneSchedule(source, `Disponibilité ${schedules.length + 1}`)
                    persistSchedules([...schedules, created], created.id)
                    setEditing(created)
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                  <Plus size={14} aria-hidden />
                  Nouvelle disponibilité
                </button>
              </div>
              <div className="mt-5 space-y-3">
                {schedules.map((schedule) => (
                  <div
                    key={schedule.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-slate-900">{schedule.name}</p>
                        {schedule.isDefault ? (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            Par défaut
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatTimezoneOption(schedule.timezone)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {!schedule.isDefault ? (
                        <button
                          type="button"
                          onClick={() =>
                            persistSchedules(
                              schedules.map((item) => ({ ...item, isDefault: item.id === schedule.id })),
                              schedule.id,
                            )
                          }
                          className="text-xs font-medium text-slate-500 hover:text-slate-800"
                        >
                          Définir par défaut
                        </button>
                      ) : null}
                      {schedules.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => persistSchedules(schedules.filter((item) => item.id !== schedule.id))}
                          className="text-xs font-medium text-slate-400 hover:text-red-600"
                        >
                          Supprimer
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setEditing(schedule)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Modifier
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {!editing && tab === 'calendars' ? (
            <div>
              <div className="flex items-start justify-between gap-3 pr-8">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Calendriers</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Gérez les calendriers utilisés par la planification AgenticForms.
                  </p>
                </div>
                <div ref={connectRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setConnectOpen((current) => !current)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    <Plus size={14} aria-hidden />
                    Connecter un calendrier
                  </button>
                  {connectOpen ? (
                    <div className="absolute right-0 z-10 mt-1 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                      <button
                        type="button"
                        disabled={oauthBusy}
                        onClick={() => void connectGoogle()}
                        className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-slate-50 disabled:opacity-60"
                      >
                        <GoogleCalendarLogo className="h-7 w-7" />
                        <span className="text-sm font-medium text-slate-800">Google Calendar</span>
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              {disconnected ? (
                <div className="mt-5 rounded-xl border border-amber-200 bg-[#fbf6ee] px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <GoogleCalendarLogo className="h-8 w-8" />
                      <div>
                        <p className="text-sm font-medium text-slate-900">Google Calendar</p>
                        <p className="text-xs text-slate-500">{calendarEmail}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={oauthBusy}
                      onClick={() => void connectGoogle(true)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                    >
                      Reconnecter
                    </button>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-900">Calendrier déconnecté</p>
                  <p className="text-sm text-slate-500">
                    Impossible d’accéder à votre calendrier — veuillez reconnecter.
                  </p>
                </div>
              ) : null}

              {connected ? (
                <div className="mt-5 rounded-xl border border-slate-200 bg-white">
                  <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <GoogleCalendarLogo className="h-8 w-8" />
                      <div>
                        <p className="text-sm font-medium text-slate-900">Google Calendar</p>
                        <p className="text-xs text-slate-500">{calendarEmail}</p>
                      </div>
                    </div>
                    <div ref={menuRef} className="relative">
                      <button
                        type="button"
                        aria-label="Options du calendrier"
                        onClick={() => setCalendarMenuOpen((current) => !current)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <MoreHorizontal size={16} />
                      </button>
                      {calendarMenuOpen ? (
                        <div className="absolute right-0 z-10 mt-1 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                          <button
                            type="button"
                            onClick={() => void disconnectCalendar(false)}
                            className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                          >
                            Déconnecter
                          </button>
                          <button
                            type="button"
                            onClick={() => void disconnectCalendar(true)}
                            className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                          >
                            Supprimer
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-sm font-medium text-slate-800">Vérifier les conflits</p>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-sm text-slate-700">{calendarEmail}</span>
                        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-800">
                          Calendrier de réservation
                        </span>
                      </div>
                      <Toggle
                        checked={conflictIds.includes(calendarEmail)}
                        onChange={(value) =>
                          onChange({
                            conflictCalendars: value ? calendarEmail : '',
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              ) : null}

              {!connected && !disconnected ? (
                <p className="mt-8 text-sm text-slate-500">
                  Aucun calendrier connecté. Connectez Google Calendar pour éviter les doubles réservations.
                </p>
              ) : null}
              {oauthError ? <p className="mt-3 text-sm text-red-600">{oauthError}</p> : null}

              <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-4">
                <p className="text-sm font-medium text-slate-800">Calendrier où ajouter les événements</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Les événements réservés seront enregistrés dans ce calendrier.
                </p>
                <div className="relative mt-3">
                  <select
                    value={connected ? destination : ''}
                    disabled={!connected}
                    onChange={(event) => onChange({ destinationCalendar: event.target.value })}
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2.5 pr-8 text-sm outline-none disabled:bg-slate-50 disabled:text-slate-400"
                  >
                    {connected ? (
                      (calendars.length ? calendars : [{ id: calendarEmail, summary: calendarEmail, primary: true }]).map(
                        (calendar) => (
                          <option key={calendar.id} value={calendar.id}>
                            {calendar.summary} (Google — {calendarEmail})
                          </option>
                        ),
                      )
                    ) : (
                      <option value="">Sélectionner un calendrier</option>
                    )}
                  </select>
                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-slate-400"
                    aria-hidden
                  />
                </div>
              </div>
            </div>
          ) : null}

          {!editing && tab === 'apps' ? (
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Apps</h3>
              <p className="mt-1 text-sm text-slate-500">
                Gérez les applications utilisées par vos liens de planification.
              </p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <ComingSoonAppCard
                  type="zoom"
                  title="Zoom"
                  description="Créer automatiquement des réunions Zoom lors de la planification d’appels."
                />
                <ComingSoonAppCard
                  type="teams"
                  title="Microsoft Teams"
                  description="Créer automatiquement des réunions Microsoft Teams lors de la planification d’appels."
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  )
}

function ComingSoonAppCard({
  type,
  title,
  description,
}: {
  type: 'zoom' | 'teams'
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50 [&_svg]:h-6 [&_svg]:w-6">
          <LocationTypeIcon type={type} />
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
          <Lock size={12} aria-hidden />
          Bientôt disponible
        </span>
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  )
}

function WorkingHoursEditor({
  schedule,
  onCancel,
  onSave,
}: {
  schedule: AvailabilitySchedule
  onCancel: () => void
  onSave: (next: AvailabilitySchedule) => void
}) {
  const [draft, setDraft] = useState(schedule)

  useEffect(() => {
    setDraft(schedule)
  }, [schedule])

  function updateDay(id: WeekDayId, patch: Partial<AvailabilitySchedule['days'][WeekDayId]>) {
    setDraft((current) => ({
      ...current,
      days: {
        ...current.days,
        [id]: { ...current.days[id], ...patch },
      },
    }))
  }

  function copyDay(from: WeekDayId) {
    const source = draft.days[from]
    setDraft((current) => ({
      ...current,
      days: WEEK_DAYS.reduce(
        (acc, day) => {
          acc[day.id] =
            day.id === from || !current.days[day.id].enabled
              ? current.days[day.id]
              : {
                  enabled: true,
                  slots: source.slots.map((slot) => ({ ...slot })),
                }
          return acc
        },
        {} as AvailabilitySchedule['days'],
      ),
    }))
  }

  return (
    <div>
      <h3 className="pr-8 text-lg font-semibold text-slate-900">Modifier les heures</h3>
      <label className="mt-4 block text-sm font-medium text-slate-800">
        Nom
        <input
          value={draft.name}
          onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
          className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
        />
      </label>
      <label className="mt-3 block text-sm font-medium text-slate-800">
        Fuseau horaire
        <select
          value={draft.timezone}
          onChange={(event) => setDraft((current) => ({ ...current, timezone: event.target.value }))}
          className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none"
        >
          {SCHEDULING_TIMEZONES.map((zone) => (
            <option key={zone.id} value={zone.id}>
              {formatTimezoneOption(zone.id)}
            </option>
          ))}
        </select>
      </label>

      <div className="mt-5 space-y-2">
        {WEEK_DAYS.map((day) => {
          const current = draft.days[day.id]
          return (
            <div key={day.id} className="flex items-start gap-3 rounded-lg px-1 py-1.5">
              <div className="flex w-16 shrink-0 items-center gap-2 pt-2">
                <Toggle checked={current.enabled} onChange={(value) => updateDay(day.id, { enabled: value })} />
                <span className="text-sm font-medium text-slate-700">{day.label}</span>
              </div>
              <div className="min-w-0 flex-1">
                {current.enabled ? (
                  <div className="space-y-2">
                    {current.slots.map((slot, index) => (
                      <div key={`${day.id}-${index}`} className="flex items-center gap-2">
                        <select
                          value={slot.start}
                          onChange={(event) => {
                            const slots = current.slots.map((item, slotIndex) =>
                              slotIndex === index ? { ...item, start: event.target.value } : item,
                            )
                            updateDay(day.id, { slots })
                          }}
                          className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm outline-none"
                        >
                          {TIME_OPTIONS.map((time) => (
                            <option key={time} value={time}>
                              {time}
                            </option>
                          ))}
                        </select>
                        <span className="text-slate-400">–</span>
                        <select
                          value={slot.end}
                          onChange={(event) => {
                            const slots = current.slots.map((item, slotIndex) =>
                              slotIndex === index ? { ...item, end: event.target.value } : item,
                            )
                            updateDay(day.id, { slots })
                          }}
                          className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm outline-none"
                        >
                          {TIME_OPTIONS.map((time) => (
                            <option key={time} value={time}>
                              {time}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          aria-label="Dupliquer ces horaires"
                          onClick={() => copyDay(day.id)}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Ajouter un créneau"
                          onClick={() =>
                            updateDay(day.id, {
                              slots: [...current.slots, { start: '09:00', end: '17:00' }],
                            })
                          }
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="pt-2 text-sm text-slate-400">Indisponible</p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <label className="mt-5 flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={draft.isDefault}
          onChange={(event) => setDraft((current) => ({ ...current, isDefault: event.target.checked }))}
        />
        Définir comme disponibilité par défaut
      </label>

      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={() => onSave({ ...draft, name: draft.name.trim() || 'Disponibilité' })}
          className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Enregistrer
        </button>
      </div>
    </div>
  )
}
