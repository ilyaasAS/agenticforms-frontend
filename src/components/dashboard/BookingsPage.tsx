import { useCallback, useEffect, useMemo, useState } from 'react'
import { DashboardLayout } from './DashboardLayout'
import {
  bookGoogleCalendarEvent,
  cancelGoogleCalendarEventAuth,
  fetchGoogleCalendarBookings,
  listGoogleCalendars,
  rescheduleGoogleCalendarEvent,
  type GoogleCalendarAvailabilityRequest,
  type GoogleCalendarBooking,
  type GoogleCalendarItem,
} from '../../api/googleCalendarApi'
import { getForm, listForms } from '../../api/formApi'
import type { FormSummary } from '../../forms/types'
import { useWorkspace } from '../../workspace/WorkspaceContext'
import { durationMinutesFromLabel, parseSchedulingMeta, type SchedulingMeta } from '../builder/scheduling/schedulingMeta'
import {
  parseAvailabilitySchedules,
  type AvailabilitySchedule,
} from '../builder/scheduling/schedulingAvailability'
import { NativeInteractiveCalendar } from '../builder/scheduling/NativeInteractiveCalendar'
import { toUserFacingErrorMessage } from '../../api/client'
import { ConfirmActionModal } from '../ui/ConfirmActionModal'
import {
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'

type Tab = 'upcoming' | 'past'

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

function isPast(iso: string): boolean {
  try {
    return new Date(iso) < new Date()
  } catch {
    return false
  }
}

function StatusBadge({ past }: { past: boolean }) {
  if (past) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
        Passé
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      À venir
    </span>
  )
}

export function BookingsPage() {
  const [bookings, setBookings] = useState<GoogleCalendarBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState<string | null>(null)
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null)
  const [cancelError, setCancelError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('upcoming')
  const [search, setSearch] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const [rescheduleTarget, setRescheduleTarget] = useState<GoogleCalendarBooking | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [calendars, setCalendars] = useState<GoogleCalendarItem[]>([])
  const [forms, setForms] = useState<FormSummary[]>([])
  const { activeWorkspaceId } = useWorkspace()

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [data, calData] = await Promise.all([
        fetchGoogleCalendarBookings(),
        listGoogleCalendars().catch(() => ({ calendars: [] })),
      ])
      setBookings(data)
      setCalendars(calData.calendars)
      if (activeWorkspaceId) {
        listForms(activeWorkspaceId).then(setForms).catch(() => {})
      }
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [activeWorkspaceId])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(id)
  }, [toast])

  const filtered = useMemo(() => {
    let list = bookings
    if (tab === 'upcoming') {
      list = list.filter((b) => !isPast(b.start))
    } else {
      list = list.filter((b) => isPast(b.start))
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(
        (b) =>
          (b.summary || '').toLowerCase().includes(q) ||
          (b.guestName || '').toLowerCase().includes(q) ||
          (b.guestEmail || '').toLowerCase().includes(q),
      )
    }
    return list
  }, [bookings, tab, search])

  async function confirmCancel() {
    if (!cancelTargetId) return
    setCancelling(cancelTargetId)
    setCancelError(null)
    try {
      await cancelGoogleCalendarEventAuth(cancelTargetId, undefined, true)
      setBookings((prev) => prev.filter((b) => b.eventId !== cancelTargetId))
      setCancelTargetId(null)
      setToast('Réservation annulée — e-mails envoyés.')
    } catch (err) {
      setCancelError(toUserFacingErrorMessage(err))
    } finally {
      setCancelling(null)
    }
  }

  const upcomingCount = bookings.filter((b) => !isPast(b.start)).length
  const pastCount = bookings.filter((b) => isPast(b.start)).length

  return (
    <DashboardLayout>
      <main className="flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Réservations</h1>
            <p className="mt-1 text-sm text-slate-500">
              Gérez tous vos rendez-vous Google Calendar.
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition"
          >
            <Plus size={16} />
            Créer un rendez-vous
          </button>
        </div>

        {/* Tabs + Search */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
            <button
              onClick={() => setTab('upcoming')}
              className={`rounded-md px-4 py-2 text-sm font-medium transition ${
                tab === 'upcoming'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              À venir ({upcomingCount})
            </button>
            <button
              onClick={() => setTab('past')}
              className={`rounded-md px-4 py-2 text-sm font-medium transition ${
                tab === 'past'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Passés ({pastCount})
            </button>
          </div>

          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher…"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none sm:w-64"
            />
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              onClick={() => void load()}
              className="mt-3 text-sm font-medium text-red-700 underline"
            >
              Réessayer
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 px-6 py-16 text-center">
            <Calendar className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-500">
              {search.trim()
                ? 'Aucun résultat pour cette recherche.'
                : tab === 'upcoming'
                  ? 'Aucune réservation à venir.'
                  : 'Aucune réservation passée.'}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Rendez-vous
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Client
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Date & heure
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Statut
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((booking) => {
                  const past = isPast(booking.start)
                  return (
                    <tr key={booking.eventId} className="hover:bg-slate-50/60 transition">
                      <td className="px-4 py-3.5">
                        <p className="text-sm font-medium text-slate-900">
                          {booking.summary || 'Rendez-vous'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div>
                          {booking.guestName && (
                            <p className="text-sm text-slate-900">{booking.guestName}</p>
                          )}
                          {booking.guestEmail && (
                            <p className="text-xs text-slate-500">{booking.guestEmail}</p>
                          )}
                          {!booking.guestName && !booking.guestEmail && (
                            <p className="text-sm text-slate-400 italic">—</p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2 text-sm text-slate-700">
                          <Clock size={14} className="shrink-0 text-slate-400" />
                          {formatDateTime(booking.start)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge past={past} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {booking.htmlLink && (
                            <a
                              href={booking.htmlLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition"
                              title="Voir dans Google Calendar"
                            >
                              <Calendar size={14} />
                            </a>
                          )}
                          {!past && (
                            <>
                              <button
                                onClick={() => setRescheduleTarget(booking)}
                                className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition"
                                title="Modifier l'heure"
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                onClick={() => {
                                  setCancelError(null)
                                  setCancelTargetId(booking.eventId)
                                }}
                                disabled={cancelling === booking.eventId}
                                className="rounded-lg border border-red-200 p-2 text-red-500 hover:bg-red-50 hover:text-red-700 transition disabled:opacity-50"
                                title="Annuler la réservation"
                              >
                                {cancelling === booking.eventId ? (
                                  <Loader2 size={14} className="animate-spin" />
                                ) : (
                                  <Trash2 size={14} />
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Toast */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl bg-slate-900 px-5 py-3 text-sm text-white shadow-lg">
            <CheckCircle2 size={16} className="text-emerald-400" />
            {toast}
            <button onClick={() => setToast(null)} className="ml-2 text-white/60 hover:text-white">
              <X size={14} />
            </button>
          </div>
        )}

        {/* Create Modal */}
        {showCreate && (
          <CreateBookingModal
            calendars={calendars}
            forms={forms}
            onClose={() => setShowCreate(false)}
            onCreated={() => {
              setShowCreate(false)
              setToast('Rendez-vous créé — e-mails envoyés.')
              void load()
            }}
          />
        )}

        {/* Reschedule Modal */}
        {rescheduleTarget && (
          <RescheduleModal
            booking={rescheduleTarget}
            calendars={calendars}
            forms={forms}
            onClose={() => setRescheduleTarget(null)}
            onRescheduled={(startLabel) => {
              setRescheduleTarget(null)
              setToast(`Créneau modifié : ${startLabel}. E-mails envoyés.`)
              void load()
            }}
          />
        )}

        {cancelTargetId ? (
          <ConfirmActionModal
            title="Annuler cette réservation ?"
            message="Le client et vous recevrez un e-mail de notification."
            busy={cancelling === cancelTargetId}
            busyLabel="Annulation…"
            error={cancelError}
            onCancel={() => {
              if (cancelling) return
              setCancelTargetId(null)
              setCancelError(null)
            }}
            onConfirm={() => void confirmCancel()}
          />
        ) : null}
      </main>
    </DashboardLayout>
  )
}

function RescheduleModal({
  booking,
  calendars,
  forms,
  onClose,
  onRescheduled,
}: {
  booking: GoogleCalendarBooking
  calendars: GoogleCalendarItem[]
  forms: FormSummary[]
  onClose: () => void
  onRescheduled: (startLabel: string) => void
}) {
  const { activeWorkspaceId } = useWorkspace()
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [duration, setDuration] = useState(30)
  const [calendarId, setCalendarId] = useState('')
  const [selectedFormId, setSelectedFormId] = useState<number | null>(null)
  const [schedules, setSchedules] = useState<AvailabilitySchedule[]>([])
  const [selectedScheduleId, setSelectedScheduleId] = useState('')
  const [formMeta, setFormMeta] = useState<SchedulingMeta | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone

  useEffect(() => {
    if (!selectedFormId || !activeWorkspaceId) {
      setSchedules([])
      setSelectedScheduleId('')
      setFormMeta(null)
      return
    }
    getForm(activeWorkspaceId, selectedFormId)
      .then((detail) => {
        const schedulingPage = detail.pages?.find((p) => p.type === 'scheduling')
        if (!schedulingPage?.description) {
          setSchedules([])
          setFormMeta(null)
          return
        }
        const meta = parseSchedulingMeta(schedulingPage.description)
        setFormMeta(meta)
        const parsed = parseAvailabilitySchedules(meta.availabilitySchedules)
        setSchedules(parsed)
        const def = parsed.find((s) => s.isDefault)
        setSelectedScheduleId(def?.id || parsed[0]?.id || '')
        if (meta.destinationCalendar) setCalendarId(meta.destinationCalendar)
      })
      .catch(() => {
        setSchedules([])
        setFormMeta(null)
      })
  }, [selectedFormId, activeWorkspaceId])

  const calendarMeta = useMemo<SchedulingMeta | null>(() => {
    if (!formMeta) return null
    const sched = schedules.find((s) => s.id === selectedScheduleId)
    return {
      ...formMeta,
      availabilitySchedule: selectedScheduleId || formMeta.availabilitySchedule,
      availabilitySchedules: schedules.length ? JSON.stringify(schedules) : formMeta.availabilitySchedules,
      timezone: sched?.timezone || formMeta.timezone,
    }
  }, [formMeta, schedules, selectedScheduleId])

  async function handleSubmit() {
    if (!date || !time) {
      setError('Veuillez sélectionner un créneau.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const effectiveDuration = calendarMeta
        ? durationMinutesFromLabel(calendarMeta.durationLabel)
        : duration
      const result = await rescheduleGoogleCalendarEvent(booking.eventId, {
        date,
        startTime: time,
        durationMinutes: effectiveDuration,
        timezone: tz,
        calendarId: calendarId || undefined,
      })
      onRescheduled(result.startLabel)
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 overflow-y-auto py-8" onClick={onClose}>
      <div
        className={`w-full rounded-2xl bg-white p-6 shadow-xl ${calendarMeta ? 'max-w-2xl' : 'max-w-md'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Modifier le créneau</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

        <p className="mb-4 text-sm text-slate-500">
          <span className="font-medium text-slate-700">{booking.summary || 'Rendez-vous'}</span>
          {booking.guestName && <> · {booking.guestName}</>}
          {booking.guestEmail && <> ({booking.guestEmail})</>}
        </p>

        <div className="space-y-4">
          {forms.length > 0 && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">
                Formulaire associé <span className="font-normal text-slate-400">(optionnel)</span>
              </span>
              <select
                value={selectedFormId ?? ''}
                onChange={(e) => {
                  setSelectedFormId(e.target.value ? Number(e.target.value) : null)
                  setDate('')
                  setTime('')
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Aucun</option>
                {forms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.title || `Formulaire #${f.id}`}
                  </option>
                ))}
              </select>
            </label>
          )}

          {schedules.length > 1 && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Disponibilité</span>
              <select
                value={selectedScheduleId}
                onChange={(e) => { setSelectedScheduleId(e.target.value); setDate(''); setTime('') }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                {schedules.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}{s.isDefault ? ' (par défaut)' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}

          {calendarMeta ? (
            <div>
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Nouveau créneau</span>
              <div className="rounded-lg border border-slate-200 p-2">
                <NativeInteractiveCalendar
                  meta={calendarMeta}
                  selectedDate={date || null}
                  selectedSlot={time || null}
                  onSelectDate={(d) => { setDate(d || ''); setTime('') }}
                  onSelectSlot={(s) => setTime(s || '')}
                />
              </div>
              {date && time && (
                <p className="mt-2 text-xs text-emerald-600 font-medium">
                  {date} à {time}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Nouvelle date</span>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    min={new Date().toISOString().slice(0, 10)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Nouvelle heure</span>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </label>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Durée (minutes)</span>
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                >
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>1 heure</option>
                  <option value={90}>1h30</option>
                  <option value={120}>2 heures</option>
                </select>
              </label>
              {calendars.length > 1 && (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Calendrier</span>
                  <select
                    value={calendarId}
                    onChange={(e) => setCalendarId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">Par défaut (principal)</option>
                    {calendars.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.summary}{c.primary ? ' (principal)' : ''}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </>
          )}
        </div>

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            onClick={() => void handleSubmit()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {busy && <Loader2 size={14} className="animate-spin" />}
            Confirmer
          </button>
        </div>
      </div>
    </div>
  )
}

function CreateBookingModal({
  calendars,
  forms,
  onClose,
  onCreated,
}: {
  calendars: GoogleCalendarItem[]
  forms: FormSummary[]
  onClose: () => void
  onCreated: () => void
}) {
  const { activeWorkspaceId } = useWorkspace()
  const [title, setTitle] = useState('Rendez-vous')
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [duration, setDuration] = useState(30)
  const [calendarId, setCalendarId] = useState('')
  const [selectedFormId, setSelectedFormId] = useState<number | null>(null)
  const [schedules, setSchedules] = useState<AvailabilitySchedule[]>([])
  const [selectedScheduleId, setSelectedScheduleId] = useState('')
  const [formMeta, setFormMeta] = useState<SchedulingMeta | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone

  useEffect(() => {
    if (!selectedFormId || !activeWorkspaceId) {
      setSchedules([])
      setSelectedScheduleId('')
      setFormMeta(null)
      setDate('')
      setTime('')
      return
    }
    getForm(activeWorkspaceId, selectedFormId)
      .then((detail) => {
        const schedulingPage = detail.pages?.find((p) => p.type === 'scheduling')
        if (!schedulingPage?.description) {
          setSchedules([])
          setFormMeta(null)
          return
        }
        const meta = parseSchedulingMeta(schedulingPage.description)
        setFormMeta(meta)
        const parsed = parseAvailabilitySchedules(meta.availabilitySchedules)
        setSchedules(parsed)
        const def = parsed.find((s) => s.isDefault)
        setSelectedScheduleId(def?.id || parsed[0]?.id || '')
        if (meta.destinationCalendar) setCalendarId(meta.destinationCalendar)
      })
      .catch(() => {
        setSchedules([])
        setFormMeta(null)
      })
  }, [selectedFormId, activeWorkspaceId])

  const calendarMeta = useMemo<SchedulingMeta | null>(() => {
    if (!formMeta) return null
    const sched = schedules.find((s) => s.id === selectedScheduleId)
    return {
      ...formMeta,
      availabilitySchedule: selectedScheduleId || formMeta.availabilitySchedule,
      availabilitySchedules: schedules.length ? JSON.stringify(schedules) : formMeta.availabilitySchedules,
      timezone: sched?.timezone || formMeta.timezone,
    }
  }, [formMeta, schedules, selectedScheduleId])

  async function handleSubmit() {
    if (!date || !time) {
      setError('Veuillez sélectionner un créneau.')
      return
    }
    if (!guestName.trim() || !guestEmail.trim()) {
      setError('Veuillez renseigner le nom et l\'e-mail du client.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const selectedSched = schedules.find((s) => s.id === selectedScheduleId)
      const schedJson = schedules.length
        ? JSON.stringify(schedules)
        : '[]'
      const effectiveDuration = calendarMeta
        ? durationMinutesFromLabel(calendarMeta.durationLabel)
        : duration
      const availability: GoogleCalendarAvailabilityRequest = {
        timezone: selectedSched?.timezone || tz,
        durationMinutes: effectiveDuration,
        incrementMinutes: effectiveDuration,
        minNoticeEnabled: false,
        minNoticeHours: 0,
        bufferEnabled: false,
        bufferBefore: '0',
        bufferAfter: '0',
        limitFutureBookings: false,
        limitFutureMode: 'days',
        limitFutureDays: 365,
        limitFutureStart: '',
        limitFutureEnd: '',
        availabilitySchedulesJson: schedJson,
        availabilityScheduleId: selectedScheduleId || '',
        calendarId: calendarId || '',
        fromDate: date,
        toDate: date,
      }
      await bookGoogleCalendarEvent(
        {
          date,
          startTime: time,
          guestEmail: guestEmail.trim(),
          guestName: guestName.trim(),
          title: title.trim() || 'Rendez-vous',
          description: '',
          location: '',
          locationType: '',
          sendCalendarInvite: true,
          reminderMinutes: 0,
          availability,
        },
        selectedFormId ? { authFormId: selectedFormId } : undefined,
      )
      onCreated()
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 overflow-y-auto py-8" onClick={onClose}>
      <div
        className={`w-full rounded-2xl bg-white p-6 shadow-xl ${calendarMeta ? 'max-w-2xl' : 'max-w-md'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Créer un rendez-vous</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Titre</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Rendez-vous"
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Nom du client</span>
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Nom"
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">E-mail du client</span>
            <input
              type="email"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              placeholder="client@exemple.com"
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </label>

          {forms.length > 0 && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">
                Formulaire associé <span className="font-normal text-slate-400">(optionnel)</span>
              </span>
              <select
                value={selectedFormId ?? ''}
                onChange={(e) => setSelectedFormId(e.target.value ? Number(e.target.value) : null)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Aucun</option>
                {forms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.title || `Formulaire #${f.id}`}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-400">
                Si sélectionné, le client recevra un lien pour modifier/annuler sa réservation.
              </p>
            </label>
          )}

          {schedules.length > 1 && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Disponibilité</span>
              <select
                value={selectedScheduleId}
                onChange={(e) => setSelectedScheduleId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                {schedules.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}{s.isDefault ? ' (par défaut)' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}

          {calendarMeta ? (
            <div>
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Créneau</span>
              <div className="rounded-lg border border-slate-200 p-2">
                <NativeInteractiveCalendar
                  meta={calendarMeta}
                  selectedDate={date || null}
                  selectedSlot={time || null}
                  onSelectDate={(d) => { setDate(d || ''); setTime('') }}
                  onSelectSlot={(s) => setTime(s || '')}
                />
              </div>
              {date && time && (
                <p className="mt-2 text-xs text-emerald-600 font-medium">
                  {date} à {time}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Date</span>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    min={new Date().toISOString().slice(0, 10)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Heure</span>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </label>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Durée</span>
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                >
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>1 heure</option>
                  <option value={90}>1h30</option>
                  <option value={120}>2 heures</option>
                </select>
              </label>
            </>
          )}

          {calendars.length > 1 && !selectedFormId && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Calendrier</span>
              <select
                value={calendarId}
                onChange={(e) => setCalendarId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Par défaut (principal)</option>
                {calendars.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.summary}{c.primary ? ' (principal)' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            onClick={() => void handleSubmit()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {busy && <Loader2 size={14} className="animate-spin" />}
            Créer
          </button>
        </div>
      </div>
    </div>
  )
}
