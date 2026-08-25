import {
  AlertTriangle,
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Copy,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Settings,
  Trash2,
  User,
  Users,
  Video,
} from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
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
import type { FieldType } from '../../../forms/types'
import {
  ELEMENT_BADGE_BASE_CLASS,
  ELEMENT_BADGE_TONE_CLASS,
  ELEMENT_CATALOG,
  type CatalogElement,
} from '../elements/elementCatalog'
import { SIMILAR_FIELD_CATALOG_IDS, fieldTypeDisplayName } from '../fields/fieldTypeLabels'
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
  caption?: string | null
  uiComponent?: string | null
  fieldType?: string | null
  required?: boolean
  options?: string[] | null
  placeholder?: string | null
}

function bookingFieldType(field: NativeBookingField): string {
  return (field.fieldType ?? '').toUpperCase()
}

function bookingDisplayLabel(field: NativeBookingField): string {
  const caption = field.caption?.trim()
  if (caption) return caption
  return field.label?.trim() || 'Tapez votre question ici'
}

function BookingCustomFieldControl({
  field,
  value,
  interactive,
  onChange,
}: {
  field: NativeBookingField
  value: string
  interactive: boolean
  onChange: (next: string) => void
}) {
  const type = bookingFieldType(field)
  const options = (field.options ?? []).map((item) => item.trim()).filter(Boolean)
  const placeholder = field.placeholder?.trim() || 'Saisissez votre réponse'

  if (type === 'CHECKBOX') {
    const option = options[0] || field.label
    const checked = value === option || value === 'true' || value === '1' || value === 'Oui'
    return (
      <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
        <input
          type="checkbox"
          disabled={!interactive}
          checked={checked}
          onChange={(event) => onChange(event.target.checked ? option : '')}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#006BFF]"
        />
        <span className="text-sm text-slate-800">{option}</span>
      </label>
    )
  }

  if (type === 'MULTIPLE_CHOICE' || type === 'MULTISELECT') {
    const selected = new Set(
      value
        .split(/\n|,/)
        .map((item) => item.trim())
        .filter(Boolean),
    )
    const list = options.length > 0 ? options : ['Option 1', 'Option 2']
    return (
      <div className="space-y-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
        {list.map((option) => {
          const checked = selected.has(option)
          return (
            <label key={option} className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                disabled={!interactive}
                checked={checked}
                onChange={() => {
                  const next = new Set(selected)
                  if (checked) next.delete(option)
                  else next.add(option)
                  onChange([...next].join('\n'))
                }}
                className="h-4 w-4 rounded border-slate-300 text-[#006BFF]"
              />
              <span className="text-sm text-slate-800">{option}</span>
            </label>
          )
        })}
      </div>
    )
  }

  if (type === 'SINGLE_CHOICE') {
    const list = options.length > 0 ? options : ['Option 1', 'Option 2']
    return (
      <div className="space-y-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
        {list.map((option) => (
          <label key={option} className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name={`booking-field-${field.id}`}
              disabled={!interactive}
              checked={value === option}
              onChange={() => onChange(option)}
              className="h-4 w-4 border-slate-300 text-[#006BFF]"
            />
            <span className="text-sm text-slate-800">{option}</span>
          </label>
        ))}
      </div>
    )
  }

  if (type === 'DROPDOWN') {
    const list = options.length > 0 ? options : ['Option 1', 'Option 2']
    return (
      <select
        disabled={!interactive}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
      >
        <option value="">Choisir…</option>
        {list.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    )
  }

  if (type === 'TEXTAREA') {
    return (
      <textarea
        readOnly={!interactive}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={3}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 caret-slate-900 outline-none placeholder:text-slate-400"
      />
    )
  }

  const inputType =
    type === 'EMAIL'
      ? 'email'
      : type === 'PASSWORD'
        ? 'password'
        : type === 'PHONE' || type === 'NUMBER'
          ? 'tel'
          : type === 'URL'
            ? 'url'
            : 'text'

  return (
    <input
      type={inputType}
      readOnly={!interactive}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 caret-slate-900 outline-none placeholder:text-slate-400"
    />
  )
}

function BookingCustomFieldPreview({ field }: { field: NativeBookingField }) {
  const type = bookingFieldType(field)
  const options = (field.options ?? []).map((item) => item.trim()).filter(Boolean)
  const placeholder = field.placeholder?.trim() || 'Saisissez votre réponse'

  if (type === 'CHECKBOX') {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-700">
        <span className="inline-block h-4 w-4 rounded border border-slate-300 bg-white" />
        <span>{options[0] || bookingDisplayLabel(field)}</span>
      </div>
    )
  }

  if (type === 'MULTIPLE_CHOICE' || type === 'MULTISELECT') {
    const list = options.length > 0 ? options : ['Option 1', 'Option 2']
    return (
      <div className="space-y-1.5">
        {list.map((option) => (
          <div key={option} className="flex items-center gap-2 text-sm text-slate-700">
            <span className="inline-block h-4 w-4 rounded border border-slate-300 bg-white" />
            <span>{option}</span>
          </div>
        ))}
      </div>
    )
  }

  if (type === 'SINGLE_CHOICE') {
    const list = options.length > 0 ? options : ['Option 1', 'Option 2']
    return (
      <div className="space-y-1.5">
        {list.map((option) => (
          <div key={option} className="flex items-center gap-2 text-sm text-slate-700">
            <span className="inline-block h-4 w-4 rounded-full border border-slate-300 bg-white" />
            <span>{option}</span>
          </div>
        ))}
      </div>
    )
  }

  if (type === 'DROPDOWN') {
    return <span className="block text-sm text-slate-400">Choisir…</span>
  }

  if (type === 'TEXTAREA' || type === 'RICH_TEXT') {
    return <span className="block min-h-[4.5rem] rounded-md border border-dashed border-slate-200 bg-white px-2 py-2 text-sm text-slate-400">{placeholder}</span>
  }

  if (type === 'PASSWORD') {
    return (
      <span className="flex items-center gap-2 text-sm text-slate-400">
        <span aria-hidden>••••••••</span>
        <span className="text-xs text-slate-400">Mot de passe</span>
      </span>
    )
  }

  if (type === 'EMAIL') {
    return <span className="block text-sm text-slate-400">{placeholder || 'E-mail'}</span>
  }

  if (type === 'PHONE') {
    return <span className="block text-sm text-slate-400">{placeholder || 'Numéro de téléphone'}</span>
  }

  return <span className="block text-sm text-slate-400">{placeholder}</span>
}

type NativeSchedulingEditorViewProps = {
  meta: SchedulingMeta
  organizerLabel: string
  viewMode: 'event' | 'booking'
  bookingFields?: NativeBookingField[]
  selectedFieldId?: number | null
  onSelectField?: (fieldId: number) => void
  onOpenFieldSettings?: (fieldId: number) => void
  onDuplicateField?: (fieldId: number) => void
  onDeleteField?: (fieldId: number) => void
  onChangeFieldCatalog?: (fieldId: number, element: CatalogElement) => void
  onUpdateFieldLabel?: (fieldId: number, label: string) => void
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

function BookingFieldActions({
  field,
  onOpenSettings,
  onDuplicate,
  onDelete,
  onChangeCatalog,
}: {
  field: NativeBookingField
  onOpenSettings?: (fieldId: number) => void
  onDuplicate?: (fieldId: number) => void
  onDelete?: (fieldId: number) => void
  onChangeCatalog?: (fieldId: number, element: CatalogElement) => void
}) {
  const [typeOpen, setTypeOpen] = useState(false)
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number } | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)
  const fieldType = ((field.fieldType ?? 'TEXT').toUpperCase() || 'TEXT') as FieldType
  const similarIds = SIMILAR_FIELD_CATALOG_IDS[fieldType] ?? []

  useLayoutEffect(() => {
    if (!typeOpen || !triggerRef.current) {
      setPopoverPos(null)
      return
    }
    const POPOVER_W = 256
    const GAP = 8
    const MARGIN = 12
    function place() {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      const popoverH = popoverRef.current?.offsetHeight ?? 280
      let left = rect.right + GAP
      if (left + POPOVER_W > window.innerWidth - MARGIN) {
        left = Math.max(MARGIN, rect.left - GAP - POPOVER_W)
      }
      let top = rect.top
      if (top + popoverH > window.innerHeight - MARGIN) {
        top = Math.max(MARGIN, window.innerHeight - MARGIN - popoverH)
      }
      setPopoverPos({ top, left })
    }
    place()
    // Re-mesure après paint (hauteur réelle du contenu).
    requestAnimationFrame(place)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [typeOpen, similarIds.length])

  useEffect(() => {
    if (!typeOpen) return
    function onDoc(event: MouseEvent) {
      const target = event.target
      if (!(target instanceof Node)) return
      if (triggerRef.current?.contains(target)) return
      if (popoverRef.current?.contains(target)) return
      setTypeOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [typeOpen])

  const similarElements = similarIds
    .map((id) => ELEMENT_CATALOG.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => item != null)
    .filter((element) => !element.stub)
    .filter(
      (element) =>
        !(element.fieldType === fieldType && (field.uiComponent ?? '') === element.id),
    )

  const typePopover = typeOpen
    ? createPortal(
        <div
          ref={popoverRef}
          data-form-field-chrome
          className="fixed z-[90] w-64 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl"
          style={{
            top: popoverPos?.top ?? 0,
            left: popoverPos?.left ?? 0,
            visibility: popoverPos ? 'visible' : 'hidden',
          }}
        >
          <p className="mb-3 text-sm font-semibold text-slate-900">
            Modifier pour un champ similaire :
          </p>
          <div className="grid grid-cols-3 gap-2">
            {similarElements.map((element) => {
              const Icon = element.icon
              if (!Icon) return null
              const tone = ELEMENT_BADGE_TONE_CLASS[element.badgeTone]
              return (
                <button
                  key={element.id}
                  type="button"
                  disabled={!onChangeCatalog}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    setTypeOpen(false)
                    onChangeCatalog?.(field.id, element)
                  }}
                  className="flex flex-col items-center gap-1.5 rounded-xl px-1 py-2 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className={`${ELEMENT_BADGE_BASE_CLASS} ${tone}`} aria-hidden>
                    <Icon size={16} strokeWidth={2} />
                  </span>
                  <span className="line-clamp-2 text-center text-[11px] leading-tight text-slate-700">
                    {element.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>,
        document.body,
      )
    : null

  return (
    <div className="flex flex-col items-center gap-0.5 rounded-full border border-slate-200 bg-white p-1 shadow-md">
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onOpenSettings?.(field.id)
        }}
        className="flex h-8 w-8 items-center justify-center rounded-full text-[#2563eb] hover:bg-slate-50"
        aria-label="Paramètres"
        title="Paramètres"
      >
        <Settings size={16} strokeWidth={2} />
      </button>
      {similarIds.length > 0 ? (
        <div className="relative">
          <button
            ref={triggerRef}
            type="button"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              setTypeOpen((open) => !open)
            }}
            className="group/type relative flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-slate-50"
            aria-label="Changer le type"
            aria-expanded={typeOpen}
          >
            <ArrowLeftRight size={15} strokeWidth={2} aria-hidden />
            {!typeOpen ? (
              <span className="pointer-events-none absolute top-1/2 left-full z-30 ml-2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-left text-xs text-white shadow-lg group-hover/type:block">
                <span className="block font-semibold">Changer le type</span>
                <span className="block text-[11px] text-slate-300">
                  {fieldTypeDisplayName(fieldType)}
                </span>
              </span>
            ) : null}
          </button>
          {typePopover}
        </div>
      ) : null}
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onDuplicate?.(field.id)
        }}
        className="flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-slate-50"
        aria-label="Dupliquer"
        title="Dupliquer"
      >
        <Copy size={15} strokeWidth={2} />
      </button>
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onDelete?.(field.id)
        }}
        className="flex h-8 w-8 items-center justify-center rounded-full text-red-500 hover:bg-red-50"
        aria-label="Supprimer"
        title="Supprimer"
      >
        <Trash2 size={15} strokeWidth={2} />
      </button>
    </div>
  )
}

function BookingFormView({
  meta,
  organizerLabel,
  bookingFields,
  selectedFieldId,
  onSelectField,
  onOpenFieldSettings,
  onDuplicateField,
  onDeleteField,
  onChangeFieldCatalog,
  onUpdateFieldLabel,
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
  onOpenFieldSettings?: (fieldId: number) => void
  onDuplicateField?: (fieldId: number) => void
  onDeleteField?: (fieldId: number) => void
  onChangeFieldCatalog?: (fieldId: number, element: CatalogElement) => void
  onUpdateFieldLabel?: (fieldId: number, label: string) => void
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

      <div
        className={`space-y-4 rounded-xl border border-slate-100 bg-slate-50/40 px-4 py-4 ${
          editorMode ? 'pr-14' : ''
        }`}
      >
        <p className="text-sm font-semibold text-slate-900">Vos informations</p>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">Nom</span>
          <input
            readOnly={!interactive}
            value={interactive ? guestName : ''}
            onChange={(event) => setGuestName(event.target.value)}
            placeholder="Nom"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 caret-slate-900 outline-none placeholder:text-slate-400"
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
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-9 text-sm text-slate-900 caret-slate-900 outline-none placeholder:text-slate-400"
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
            const selected = selectedFieldId === field.id
            return (
              <div key={field.id} className="relative" data-form-field-chrome>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectField?.(field.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      onSelectField?.(field.id)
                    }
                  }}
                  className={`block w-full rounded-lg border px-3 py-2.5 text-left text-sm transition ${
                    selected
                      ? 'border-[#006BFF] bg-blue-50/50 ring-2 ring-[#006BFF]/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <input
                    value={bookingDisplayLabel(field)}
                    onChange={(event) => onUpdateFieldLabel?.(field.id, event.target.value)}
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelectField?.(field.id)
                    }}
                    className="mb-1.5 w-full bg-transparent text-xs font-medium text-slate-600 outline-none"
                    placeholder="Tapez votre question ici"
                  />
                  {field.required ? (
                    <span className="sr-only">Obligatoire</span>
                  ) : null}
                  <BookingCustomFieldPreview field={field} />
                </div>
                {selected ? (
                  <div className="absolute top-1/2 -right-12 z-20 -translate-y-1/2">
                    <BookingFieldActions
                      field={field}
                      onOpenSettings={onOpenFieldSettings}
                      onDuplicate={onDuplicateField}
                      onDelete={onDeleteField}
                      onChangeCatalog={onChangeFieldCatalog}
                    />
                  </div>
                ) : null}
              </div>
            )
          }
          const value = interactive ? (customAnswers[field.id] ?? '') : ''
          return (
            <div key={field.id} className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                {field.label}
                {field.required ? <span className="text-red-500"> *</span> : null}
              </span>
              <BookingCustomFieldControl
                field={field}
                value={value}
                interactive={interactive}
                onChange={(next) =>
                  setCustomAnswers((current) => ({ ...current, [field.id]: next }))
                }
              />
            </div>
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
  onOpenFieldSettings,
  onDuplicateField,
  onDeleteField,
  onChangeFieldCatalog,
  onUpdateFieldLabel,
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
    <div className="relative w-full max-w-[920px] overflow-visible rounded-2xl bg-white px-6 py-6 text-slate-900 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
      {showForm ? (
        <BookingFormView
          meta={meta}
          organizerLabel={organizerLabel}
          bookingFields={bookingFields}
          selectedFieldId={selectedFieldId}
          onSelectField={onSelectField}
          onOpenFieldSettings={onOpenFieldSettings}
          onDuplicateField={onDuplicateField}
          onDeleteField={onDeleteField}
          onChangeFieldCatalog={onChangeFieldCatalog}
          onUpdateFieldLabel={onUpdateFieldLabel}
          selectedDate={selectedDate}
          selectedSlot={selectedSlot}
          formId={formId}
          prefills={prefills}
          onBooked={onBooked}
          onFieldAnswers={onFieldAnswers}
          previousEventId={previousEventId}
          onBack={
            isEditorPreview
              ? () => onEnterEvent?.()
              : () => {
                  setSelectedSlot(null)
                }
          }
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
