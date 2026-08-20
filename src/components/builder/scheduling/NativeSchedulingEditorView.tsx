import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  User,
  Users,
  Video,
} from 'lucide-react'
import { useState } from 'react'
import { SafeCoverImage } from '../cover/SafeCoverImage'
import { NativeInteractiveCalendar } from './NativeInteractiveCalendar'
import { GuestInvitesSection } from './GuestInvitesSection'
import {
  guestInvitesPayload,
  resolveInvitedGuestsForBooking,
  type InvitedGuest,
} from './guestInviteHelpers'
import {
  bookGoogleCalendarEvent,
  buildAvailabilityRequestFromMeta,
} from '../../../api/googleCalendarApi'
import { toUserFacingErrorMessage } from '../../../api/client'
import {
  formatTimezoneOption,
  isPhoneLocation,
  isSchedulingSlotField,
  isVideoLocation,
  nativeLocationLabel,
  type SchedulingMeta,
} from './schedulingMeta'

export type NativeBookingField = {
  id: number
  label: string
  uiComponent?: string | null
  fieldType?: string | null
  required?: boolean
}

type NativeSchedulingEditorViewProps = {
  meta: SchedulingMeta
  organizerLabel: string
  viewMode: 'event' | 'booking'
  bookingFields?: NativeBookingField[]
  selectedFieldId?: number | null
  onSelectField?: (fieldId: number) => void
  onEnterBooking?: () => void
  onEnterEvent?: () => void
  formId?: number
  prefills?: { name?: string; email?: string }
  onBooked?: (value: string, eventId?: string) => void
  onFieldAnswers?: (answers: Record<number, string>) => void
  previousEventId?: string
}

function displayTitle(meta: SchedulingMeta): string {
  if (meta.eventName.trim()) return meta.eventName.trim()
  const minutes = meta.durationLabel.match(/(\d+)/)?.[1]
  return minutes ? `Réunion de ${minutes} min` : 'Réunion'
}

function AvatarFace({
  meta,
}: {
  meta: SchedulingMeta
}) {
  if (meta.avatarMode === 'custom' && meta.avatarImageUrl) {
    return (
      <SafeCoverImage
        src={meta.avatarImageUrl}
        alt=""
        className="h-10 w-10 rounded-lg object-cover"
      />
    )
  }
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1a73e8] text-white">
      <User size={18} strokeWidth={2} aria-hidden />
    </span>
  )
}

function avatarDisplayName(meta: SchedulingMeta, organizerLabel: string): string {
  if (meta.avatarMode === 'custom' && meta.avatarCustomName.trim()) {
    return meta.avatarCustomName.trim()
  }
  return organizerLabel || 'Organisateur'
}

function CalendarWarning({ organizerLabel }: { organizerLabel: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-white/55 p-4">
      <div className="max-w-sm rounded-xl border border-amber-200 bg-[#fff9eb] px-5 py-4 text-center shadow-sm">
        <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <AlertTriangle size={18} aria-hidden />
        </div>
        <p className="text-sm font-semibold text-slate-900">Calendrier non connecté</p>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Les utilisateurs suivants doivent connecter leur calendrier :
        </p>
        <p className="mt-1 text-sm font-semibold text-slate-900">{organizerLabel}</p>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          Demandez-leur de connecter Google Calendar dans Paramètres de l’événement →
          Disponibilité.
        </p>
      </div>
    </div>
  )
}

function LocationPreview({ meta }: { meta: SchedulingMeta }) {
  const label = nativeLocationLabel(meta)
  if (!label) return null
  const iconClass = 'text-slate-400'
  let icon = <MapPin size={16} className={iconClass} aria-hidden />
  if (isVideoLocation(meta.locationType)) {
    icon = <Video size={16} className={iconClass} aria-hidden />
  } else if (isPhoneLocation(meta.locationType)) {
    icon = <Phone size={16} className={iconClass} aria-hidden />
  }
  return (
    <div className="flex items-center gap-2 text-sm text-slate-600">
      {icon}
      <span>{label}</span>
    </div>
  )
}

function formatSelectedSlot(date: string, slot: string, timezone: string): string {
  const [hours, minutes] = slot.split(':').map(Number)
  const instant = new Date(`${date}T00:00:00`)
  instant.setHours(hours, minutes, 0, 0)
  return instant.toLocaleString('fr-FR', {
    timeZone: timezone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function EventCalendarView({
  meta,
  organizerLabel,
  selectedDate,
  selectedSlot,
  onSelectDate,
  onSelectSlot,
  formId,
}: {
  meta: SchedulingMeta
  organizerLabel: string
  selectedDate: string | null
  selectedSlot: string | null
  onSelectDate: (date: string | null) => void
  onSelectSlot: (slot: string | null) => void
  formId?: number
}) {
  const showWarning = !meta.calendarConnected
  const displayName = avatarDisplayName(meta, organizerLabel)

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.5fr)]">
      <div className="space-y-4 px-2 pt-2">
        <h2 className="text-xl font-semibold text-slate-900">{displayTitle(meta)}</h2>
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <User size={16} className="text-slate-400" aria-hidden />
          <span>{displayName}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Clock size={16} className="text-slate-400" aria-hidden />
          <span>{meta.durationLabel}</span>
        </div>
        {meta.meetingType === 'group' && meta.showRemainingSpots ? (
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Users size={16} className="text-slate-400" aria-hidden />
            <span>
              {meta.maxParticipants} {meta.maxParticipants > 1 ? 'places restantes' : 'place restante'}
            </span>
          </div>
        ) : null}
        <LocationPreview meta={meta} />
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Globe size={16} className="text-slate-400" aria-hidden />
          <span>{formatTimezoneOption(meta.timezone)}</span>
        </div>
      </div>

      <div className="relative min-h-[320px] rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-4">
        <NativeInteractiveCalendar
          meta={meta}
          selectedDate={selectedDate}
          selectedSlot={selectedSlot}
          onSelectDate={onSelectDate}
          onSelectSlot={onSelectSlot}
          formId={formId}
        />
        {showWarning ? <CalendarWarning organizerLabel={displayName} /> : null}
      </div>
    </div>
  )
}

function BookingFormView({
  meta,
  organizerLabel,
  bookingFields,
  selectedFieldId,
  onSelectField,
  selectedDate,
  selectedSlot,
  onBack,
  formId,
  prefills,
  onBooked,
  onFieldAnswers,
  previousEventId,
}: {
  meta: SchedulingMeta
  organizerLabel: string
  bookingFields: NativeBookingField[]
  selectedFieldId?: number | null
  onSelectField?: (fieldId: number) => void
  selectedDate: string | null
  selectedSlot: string | null
  onBack?: () => void
  formId?: number
  prefills?: { name?: string; email?: string }
  onBooked?: (value: string, eventId?: string) => void
  onFieldAnswers?: (answers: Record<number, string>) => void
  previousEventId?: string
}) {
  const showWarning = !meta.calendarConnected
  const interactive = Boolean(selectedDate && selectedSlot)
  const editorMode = Boolean(onSelectField)
  const customFields = bookingFields.filter(
    (field) => !isSchedulingSlotField({ uiComponent: field.uiComponent }),
  )
  const slotLabel =
    selectedDate && selectedSlot
      ? formatSelectedSlot(selectedDate, selectedSlot, meta.timezone)
      : 'Sélectionnez un créneau'
  const [guestName, setGuestName] = useState(prefills?.name ?? '')
  const [guestEmail, setGuestEmail] = useState(prefills?.email ?? '')
  const [customAnswers, setCustomAnswers] = useState<Record<number, string>>({})
  const [inviteName, setInviteName] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [invitedGuests, setInvitedGuests] = useState<InvitedGuest[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState<string | null>(null)

  async function handleBook() {
    if (!selectedDate || !selectedSlot) return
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
    const missing = customFields.find(
      (field) => field.required && !(customAnswers[field.id] ?? '').trim(),
    )
    if (missing) {
      setError(`Répondez à « ${missing.label} ».`)
      return
    }
    setBusy(true)
    setError(null)
    try {
      const guestInvites = guestInvitesPayload(guestsToBook)
      const result = await bookGoogleCalendarEvent(
        {
          date: selectedDate,
          startTime: selectedSlot,
          guestEmail: guestEmail.trim(),
          guestName: guestName.trim(),
          guestInvites,
          title: displayTitle(meta),
          description: meta.bookingDescription,
          location: nativeLocationLabel(meta),
          locationType: meta.locationType,
          sendCalendarInvite: meta.calendarInviteEnabled,
          reminderMinutes: meta.reminderEmailEnabled ? meta.reminderMinutes : 0,
          previousEventId: previousEventId || undefined,
          availability: buildAvailabilityRequestFromMeta(meta, selectedDate, selectedDate),
        },
        formId ? { formId } : undefined,
      )
      const value = JSON.stringify({
        label: `Réservé · ${result.startLabel}`,
        eventId: result.eventId,
        htmlLink: result.htmlLink,
        startLabel: result.startLabel,
        startAt: result.startAt ?? undefined,
        guestEmail: guestEmail.trim(),
        guestName: guestName.trim(),
        guestInvites,
        title: displayTitle(meta),
      })
      const extras: Record<number, string> = {}
      for (const field of customFields) {
        const answer = (customAnswers[field.id] ?? '').trim()
        if (answer) extras[field.id] = answer
      }
      if (Object.keys(extras).length > 0) onFieldAnswers?.(extras)
      setConfirmed(`Réservé · ${result.startLabel}`)
      onBooked?.(value, result.eventId ?? undefined)
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (confirmed) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-6 text-center">
        <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 size={20} aria-hidden />
        </div>
        <p className="text-sm font-semibold text-emerald-900">Créneau confirmé</p>
        <p className="mt-1 text-sm text-emerald-800">{confirmed}</p>
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="mt-4 text-sm font-medium text-emerald-900 underline"
          >
            Choisir un autre créneau
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="relative grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-4 px-2 pt-2">
        <h2 className="text-xl font-semibold text-slate-900">{displayTitle(meta)}</h2>
        <div className="flex items-center gap-3">
          <AvatarFace meta={meta} />
          <div>
            <p className="text-sm font-medium text-slate-900">
              {avatarDisplayName(meta, organizerLabel)}
            </p>
            {meta.avatarMode === 'host' ? (
              <p className="text-xs text-slate-500">Organisateur</p>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Clock size={16} className="text-slate-400" aria-hidden />
          <span>{meta.durationLabel}</span>
        </div>
        {meta.meetingType === 'group' && meta.showRemainingSpots ? (
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Users size={16} className="text-slate-400" aria-hidden />
            <span>
              {meta.maxParticipants} {meta.maxParticipants > 1 ? 'places restantes' : 'place restante'}
            </span>
          </div>
        ) : null}
        <LocationPreview meta={meta} />
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Globe size={16} className="text-slate-400" aria-hidden />
          <span>{meta.timezone.replace('_', '/')}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Calendar size={16} className="text-slate-400" aria-hidden />
          <span>{slotLabel}</span>
        </div>
        {meta.bookingDescription.trim() ? (
          <p className="text-sm leading-relaxed text-slate-600">{meta.bookingDescription}</p>
        ) : null}
      </div>

      <div className="space-y-4 rounded-xl border border-slate-100 bg-slate-50/40 px-4 py-4">
        <p className="text-sm font-semibold text-slate-900">Vos informations</p>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">Nom</span>
          <input
            readOnly={!interactive}
            value={interactive ? guestName : ''}
            onChange={(event) => setGuestName(event.target.value)}
            placeholder="Nom"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">E-mail</span>
          <div className="relative">
            <input
              readOnly={!interactive}
              type="email"
              value={interactive ? guestEmail : ''}
              onChange={(event) => setGuestEmail(event.target.value)}
              placeholder="E-mail"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-9 text-sm outline-none"
            />
            <Mail
              size={15}
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
          </div>
        </label>

        {meta.allowGuests ? (
          <GuestInvitesSection
            interactive={interactive}
            invitedGuests={invitedGuests}
            inviteName={inviteName}
            inviteEmail={inviteEmail}
            onInviteNameChange={setInviteName}
            onInviteEmailChange={setInviteEmail}
            onInvitedGuestsChange={setInvitedGuests}
            onError={setError}
          />
        ) : null}

        {customFields.map((field) => {
          if (editorMode) {
            return (
              <button
                key={field.id}
                type="button"
                onClick={() => onSelectField?.(field.id)}
                className={`block w-full rounded-lg border px-3 py-2.5 text-left text-sm transition ${
                  selectedFieldId === field.id
                    ? 'border-[#006BFF] bg-blue-50/50 ring-2 ring-[#006BFF]/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <span className="mb-1 block text-xs font-medium text-slate-600">{field.label}</span>
                <span className="block text-sm text-slate-400">Saisissez votre réponse</span>
              </button>
            )
          }
          const isLong = (field.fieldType ?? '').toUpperCase() === 'TEXTAREA'
          const value = interactive ? (customAnswers[field.id] ?? '') : ''
          return (
            <label key={field.id} className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">{field.label}</span>
              {isLong ? (
                <textarea
                  readOnly={!interactive}
                  value={value}
                  onChange={(event) =>
                    setCustomAnswers((current) => ({ ...current, [field.id]: event.target.value }))
                  }
                  placeholder="Saisissez votre réponse"
                  rows={3}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
                />
              ) : (
                <input
                  readOnly={!interactive}
                  value={value}
                  onChange={(event) =>
                    setCustomAnswers((current) => ({ ...current, [field.id]: event.target.value }))
                  }
                  placeholder="Saisissez votre réponse"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
                />
              )}
            </label>
          )
        })}

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
          >
            <ChevronLeft size={16} aria-hidden />
            Retour
          </button>
          <button
            type="button"
            disabled={!interactive || busy}
            onClick={() => void handleBook()}
            className="inline-flex items-center gap-2 rounded-full bg-[#f5e6c8] px-6 py-2.5 text-sm font-semibold text-slate-900 disabled:opacity-50"
          >
            {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
            {meta.bookingButtonText.trim() || 'Réserver'}
          </button>
        </div>
      </div>

      {showWarning ? <CalendarWarning organizerLabel={organizerLabel} /> : null}
    </div>
  )
}

export function NativeSchedulingEditorView({
  meta,
  organizerLabel,
  viewMode,
  bookingFields = [],
  selectedFieldId,
  onSelectField,
  onEnterBooking,
  onEnterEvent,
  formId,
  prefills,
  onBooked,
  onFieldAnswers,
  previousEventId,
}: NativeSchedulingEditorViewProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const isEditorPreview = Boolean(onEnterBooking || onEnterEvent)
  const showForm = isEditorPreview ? viewMode === 'booking' : Boolean(selectedSlot)

  return (
    <div className="relative w-full max-w-[920px] rounded-2xl bg-white px-6 py-6 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
      {showForm ? (
        <BookingFormView
          meta={meta}
          organizerLabel={organizerLabel}
          bookingFields={bookingFields}
          selectedFieldId={selectedFieldId}
          onSelectField={onSelectField}
          selectedDate={selectedDate}
          selectedSlot={selectedSlot}
          formId={formId}
          prefills={prefills}
          onBooked={onBooked}
          onFieldAnswers={onFieldAnswers}
          previousEventId={previousEventId}
          onBack={() => {
            setSelectedSlot(null)
            onEnterEvent?.()
          }}
        />
      ) : (
        <EventCalendarView
          meta={meta}
          organizerLabel={organizerLabel}
          selectedDate={selectedDate}
          selectedSlot={selectedSlot}
          formId={formId}
          onSelectDate={setSelectedDate}
          onSelectSlot={(slot) => {
            setSelectedSlot(slot)
            if (slot) onEnterBooking?.()
          }}
        />
      )}
    </div>
  )
}
