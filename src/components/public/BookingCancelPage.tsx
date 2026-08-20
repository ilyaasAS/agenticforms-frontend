import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  cancelGoogleCalendarEvent,
  modifyGoogleCalendarEvent,
  buildAvailabilityRequestFromMeta,
  fetchPublicSchedulingEvent,
} from '../../api/googleCalendarApi'
import { getPublicForm } from '../../api/publicFormApi'
import { toUserFacingErrorMessage } from '../../api/client'
import {
  parseSchedulingMeta,
  formatTimezoneOption,
  nativeLocationLabel,
  type SchedulingMeta,
} from '../builder/scheduling/schedulingMeta'
import { NativeInteractiveCalendar } from '../builder/scheduling/NativeInteractiveCalendar'
import { GuestInvitesSection } from '../builder/scheduling/GuestInvitesSection'
import {
  guestInvitesPayload,
  resolveInvitedGuestsForBooking,
  type InvitedGuest,
} from '../builder/scheduling/guestInviteHelpers'
import {
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
} from 'lucide-react'

type PageMode = 'choose' | 'cancel' | 'modify' | 'cancelled' | 'modified'

export function BookingCancelPage() {
  const { formId, eventId } = useParams<{ formId: string; eventId: string }>()
  const [mode, setMode] = useState<PageMode>('choose')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const [meta, setMeta] = useState<SchedulingMeta | null>(null)
  const [loadingMeta, setLoadingMeta] = useState(false)
  const [loadingEvent, setLoadingEvent] = useState(false)
  const [eventNotFound, setEventNotFound] = useState(false)

  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [invitedGuests, setInvitedGuests] = useState<InvitedGuest[]>([])
  const [newStartLabel, setNewStartLabel] = useState<string | null>(null)

  const numFormId = formId ? Number(formId) : undefined

  useEffect(() => {
    if (!numFormId) return
    setLoadingMeta(true)
    getPublicForm(numFormId)
      .then((form) => {
        const schedulingPage = form.pages?.find((p) => p.type === 'scheduling')
        if (schedulingPage) {
          setMeta(parseSchedulingMeta(schedulingPage.description))
        }
      })
      .catch(() => {})
      .finally(() => setLoadingMeta(false))
  }, [numFormId])

  useEffect(() => {
    if (mode !== 'modify' || !numFormId || !eventId || !meta) return
    setLoadingEvent(true)
    setError(null)
    setEventNotFound(false)
    const calendarId = meta.destinationCalendar || meta.calendarEmail || undefined
    fetchPublicSchedulingEvent(numFormId, eventId, calendarId)
      .then((event) => {
        if (event.guestName) setGuestName(event.guestName)
        if (event.guestEmail) setGuestEmail(event.guestEmail)
        if (event.date) setSelectedDate(event.date)
        if (event.startTime) setSelectedSlot(event.startTime)
        if (event.guestInvites?.length) {
          setInvitedGuests(
            event.guestInvites.map((guest) => ({
              name: guest.name?.trim() ?? '',
              email: guest.email.trim().toLowerCase(),
            })),
          )
        }
      })
      .catch((err) => {
        const message = toUserFacingErrorMessage(err)
        if (/introuvable|not found/i.test(message)) {
          setEventNotFound(true)
        } else {
          setError(message)
        }
      })
      .finally(() => setLoadingEvent(false))
  }, [mode, numFormId, eventId, meta])

  async function handleCancel() {
    if (!formId || !eventId) return
    setBusy(true)
    setError(null)
    try {
      await cancelGoogleCalendarEvent(Number(formId), eventId)
      setMode('cancelled')
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleModify() {
    if (!numFormId || !eventId || !meta || !selectedDate || !selectedSlot) return
    if (!guestName.trim() || !guestEmail.trim()) {
      setError('Indiquez votre nom et votre e-mail.')
      return
    }
    const inviteResolution = resolveInvitedGuestsForBooking(invitedGuests, inviteName, inviteEmail)
    if (inviteResolution.error) {
      setError(inviteResolution.error)
      return
    }
    const guestsToBook = inviteResolution.guests
    setBusy(true)
    setError(null)
    try {
      const result = await modifyGoogleCalendarEvent(numFormId, eventId, {
        date: selectedDate,
        startTime: selectedSlot,
        guestEmail: guestEmail.trim(),
        guestName: guestName.trim(),
        guestInvites: meta.allowGuests ? guestInvitesPayload(guestsToBook) : undefined,
        title: meta.eventName.trim() || 'Rendez-vous',
        description: meta.bookingDescription,
        location: nativeLocationLabel(meta) ?? '',
        locationType: meta.locationType,
        sendCalendarInvite: meta.calendarInviteEnabled,
        reminderMinutes: meta.reminderEmailEnabled ? meta.reminderMinutes : 0,
        availability: buildAvailabilityRequestFromMeta(meta, selectedDate, selectedDate),
      })
      setNewStartLabel(result.startLabel)
      setMode('modified')
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const slotLabel = useMemo(() => {
    if (!selectedDate || !selectedSlot || !meta) return null
    const [hours, minutes] = selectedSlot.split(':').map(Number)
    const d = new Date(`${selectedDate}T00:00:00`)
    d.setHours(hours, minutes, 0, 0)
    return d.toLocaleString('fr-FR', {
      timeZone: meta.timezone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }, [selectedDate, selectedSlot, meta])

  if (mode === 'cancelled') {
    return (
      <CenteredCard>
        <SuccessIcon />
        <h1 className="text-xl font-semibold text-slate-900">Réservation annulée</h1>
        <p className="mt-2 text-sm text-slate-500">
          Votre rendez-vous a été annulé et supprimé du calendrier.
        </p>
      </CenteredCard>
    )
  }

  if (mode === 'modified') {
    return (
      <CenteredCard>
        <SuccessIcon />
        <h1 className="text-xl font-semibold text-slate-900">Réservation mise à jour</h1>
        <p className="mt-2 text-sm text-slate-500">
          Votre rendez-vous a été mis à jour{newStartLabel ? ` : ${newStartLabel}` : ''}.
          Un e-mail de confirmation vous a été envoyé.
        </p>
      </CenteredCard>
    )
  }

  if (mode === 'cancel') {
    return (
      <CenteredCard>
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
          <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <h1 className="text-xl font-semibold text-slate-900">Annuler votre réservation</h1>
        <p className="mt-2 text-sm text-slate-500">
          Cette action supprimera votre rendez-vous du calendrier de l'organisateur.
        </p>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            onClick={() => setMode('choose')}
            className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Retour
          </button>
          <button
            onClick={handleCancel}
            disabled={busy}
            className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? 'Annulation…' : "Confirmer l'annulation"}
          </button>
        </div>
      </CenteredCard>
    )
  }

  if (mode === 'modify') {
    if (loadingMeta || !meta || loadingEvent) {
      return (
        <CenteredCard>
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-slate-400" />
          <p className="mt-2 text-sm text-slate-500">Chargement du calendrier…</p>
        </CenteredCard>
      )
    }

    if (eventNotFound) {
      return (
        <CenteredCard>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
            <Calendar className="h-6 w-6 text-amber-600" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900">Réservation introuvable</h1>
          <p className="mt-2 text-sm text-slate-500">
            Ce rendez-vous n’existe plus — il a peut-être été annulé ou remplacé par une nouvelle réservation.
          </p>
          <button
            onClick={() => {
              setMode('choose')
              setEventNotFound(false)
            }}
            className="mt-6 rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Retour
          </button>
        </CenteredCard>
      )
    }

    return (
      <div className="flex min-h-screen items-start justify-center bg-gray-50 px-4 py-12">
        <div className="w-full max-w-[960px] rounded-2xl bg-white p-8 shadow-lg">
          <h1 className="mb-6 text-xl font-semibold text-slate-900">Modifier votre réservation</h1>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,340px)_1fr]">
            <div className="space-y-4 px-2 pt-2">
              <h2 className="text-lg font-semibold text-slate-900">
                {meta.eventName.trim() || 'Rendez-vous'}
              </h2>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <Clock size={16} className="text-slate-400" />
                <span>{meta.durationLabel}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <Globe size={16} className="text-slate-400" />
                <span>{formatTimezoneOption(meta.timezone)}</span>
              </div>
              {selectedSlot && (
                <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
                  <Calendar size={16} />
                  <span>{slotLabel}</span>
                </div>
              )}

              <div className="mt-6 space-y-3 border-t pt-4">
                <p className="text-sm font-semibold text-slate-900">Vos informations</p>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-slate-600">Nom</span>
                  <input
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Votre nom"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-slate-600">E-mail</span>
                  <input
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="Votre e-mail"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
                  />
                </label>

                {meta.allowGuests ? (
                  <GuestInvitesSection
                    invitedGuests={invitedGuests}
                    inviteName={inviteName}
                    inviteEmail={inviteEmail}
                    onInviteNameChange={setInviteName}
                    onInviteEmailChange={setInviteEmail}
                    onInvitedGuestsChange={setInvitedGuests}
                    onError={setError}
                  />
                ) : null}
              </div>
            </div>

            <div className="relative min-h-[320px] rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-4">
              <NativeInteractiveCalendar
                meta={meta}
                selectedDate={selectedDate}
                selectedSlot={selectedSlot}
                onSelectDate={setSelectedDate}
                onSelectSlot={setSelectedSlot}
                formId={numFormId}
              />
            </div>
          </div>

          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

          <div className="mt-6 flex items-center gap-3">
            <button
              onClick={() => {
                setMode('choose')
                setSelectedDate(null)
                setSelectedSlot(null)
                setInvitedGuests([])
                setInviteName('')
                setInviteEmail('')
              }}
              className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Retour
            </button>
            <button
              onClick={handleModify}
              disabled={busy || !selectedSlot}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {busy && <Loader2 size={16} className="animate-spin" />}
              Confirmer les modifications
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <CenteredCard>
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
        <Calendar className="h-6 w-6 text-blue-600" />
      </div>
      <h1 className="text-xl font-semibold text-slate-900">Gérer votre réservation</h1>
      <p className="mt-2 text-sm text-slate-500">
        Que souhaitez-vous faire avec votre rendez-vous ?
      </p>
      <div className="mt-6 flex flex-col gap-3">
        <button
          onClick={() => setMode('modify')}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          Modifier le créneau
        </button>
        <button
          onClick={() => setMode('cancel')}
          className="rounded-lg border border-red-200 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          Annuler la réservation
        </button>
      </div>
    </CenteredCard>
  )
}

function CenteredCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg text-center">
        {children}
      </div>
    </div>
  )
}

function SuccessIcon() {
  return (
    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
      <CheckCircle2 className="h-6 w-6 text-emerald-600" />
    </div>
  )
}
