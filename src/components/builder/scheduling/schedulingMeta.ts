export type SchedulingProvider = 'native' | 'calendly' | 'calcom'

export type SchedulingMeetingType = 'one-on-one' | 'group' | 'collective' | 'round-robin'

export type NativeLocationType =
  | 'google_meet'
  | 'in_person'
  | 'invitee_phone'
  | 'organizer_phone'
  | 'zoom'
  | 'teams'
  | 'custom'
  | ''

export type NativeBookTiming = 'immediately' | 'on_submit'

export type SchedulingMeta = {
  provider: SchedulingProvider
  durationLabel: string
  timezone: string
  url: string
  location: string
  eventName: string
  prefillEmail: string
  prefillName: string
  prefillDate: string
  /** Page liée au compte Calendly (déconnexion du champ ≠ révocation OAuth). */
  linked: boolean
  /** Planification native */
  meetingType: SchedulingMeetingType
  slug: string
  locationType: NativeLocationType
  organizer: string
  organizerId: string
  hosts: string
  availabilitySchedule: string
  limitFutureBookings: boolean
  limitFutureMode: 'days' | 'range'
  limitFutureDays: number
  limitFutureStart: string
  limitFutureEnd: string
  minNoticeEnabled: boolean
  minNoticeHours: number
  dailyEventLimitEnabled: boolean
  dailyEventLimit: number
  bufferEnabled: boolean
  bufferBefore: string
  bufferAfter: string
  reminderEmailEnabled: boolean
  reminderMinutes: number
  calendarInviteEnabled: boolean
  customizeGoogleEvent: boolean
  googleEventTitle: string
  googleEventDescription: string
  startTimeIncrement: string
  bookOn: NativeBookTiming
  calendarConnected: boolean
  calendarEmail: string
  destinationCalendar: string
  conflictCalendars: string
  availabilitySchedules: string
  /** Page de réservation */
  bookingButtonText: string
  bookingDescription: string
  avatarMode: 'host' | 'custom'
  avatarCustomName: string
  avatarImageUrl: string
  allowGuests: boolean
  prefillEnabled: boolean
  maxParticipants: number
  showRemainingSpots: boolean
  additionalHostId: string
  roundRobinHosts: string
  locationScope: 'same' | 'separate'
}

export const SCHEDULING_TIMEZONES = [
  { id: 'Europe/Paris', label: 'Heure d’Europe centrale' },
  { id: 'Europe/London', label: 'Heure du Royaume-Uni' },
  { id: 'America/New_York', label: 'Heure de l’Est — É.-U. et Canada' },
  { id: 'UTC', label: 'UTC' },
] as const

export const NATIVE_DURATIONS = ['15 minutes', '30 minutes', '45 minutes', '60 minutes', '90 minutes']

export const NATIVE_LOCATION_OPTIONS: { id: NativeLocationType; label: string }[] = [
  { id: 'in_person', label: 'En personne' },
  { id: 'invitee_phone', label: 'Téléphone invité' },
  { id: 'organizer_phone', label: 'Téléphone organisateur' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'teams', label: 'Microsoft Teams' },
  { id: 'google_meet', label: 'Google Meet' },
  { id: 'custom', label: 'Personnalisé' },
]

export const NATIVE_BUFFER_OPTIONS = [
  'None',
  '5 min',
  '10 min',
  '15 min',
  '30 min',
  '45 min',
  '1 hour',
  '1.5 hours',
  '2 hours',
]

export const NATIVE_INCREMENT_OPTIONS = ['15', '30', '60', 'custom']

export const FALLBACK: SchedulingMeta = {
  provider: 'native',
  durationLabel: '30 minutes',
  timezone: 'Europe/Paris',
  url: '',
  location: '',
  eventName: '',
  prefillEmail: '',
  prefillName: '',
  prefillDate: '',
  linked: false,
  meetingType: 'one-on-one',
  slug: 'rdv',
  locationType: '',
  organizer: '',
  organizerId: '',
  hosts: '',
  availabilitySchedule: 'working_hours',
  limitFutureBookings: false,
  limitFutureMode: 'days',
  limitFutureDays: 60,
  limitFutureStart: '',
  limitFutureEnd: '',
  minNoticeEnabled: true,
  minNoticeHours: 4,
  dailyEventLimitEnabled: false,
  dailyEventLimit: 1,
  bufferEnabled: false,
  bufferBefore: 'None',
  bufferAfter: 'None',
    reminderEmailEnabled: true,
    reminderMinutes: 30,
    calendarInviteEnabled: true,
  customizeGoogleEvent: false,
  googleEventTitle: '',
  googleEventDescription: '',
  startTimeIncrement: '30',
  bookOn: 'immediately',
  calendarConnected: false,
  calendarEmail: '',
  destinationCalendar: '',
  conflictCalendars: '',
  availabilitySchedules: '',
  bookingButtonText: 'Réserver',
  bookingDescription: '',
  avatarMode: 'host',
  avatarCustomName: '',
  avatarImageUrl: '',
  allowGuests: false,
  prefillEnabled: false,
  maxParticipants: 5,
  showRemainingSpots: false,
  additionalHostId: '',
  roundRobinHosts: '',
  locationScope: 'same',
}

const LEGACY_TZ: Record<string, string> = {
  'Paris (GMT+02)': 'Europe/Paris',
  'Londres (GMT+01)': 'Europe/London',
  'New York (GMT-04)': 'America/New_York',
  UTC: 'UTC',
}

function parsePairs(description: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const part of description.split('|')) {
    const index = part.indexOf('=')
    if (index < 0) continue
    const key = part.slice(0, index).trim()
    const value = part.slice(index + 1).trim()
    if (key) out[key] = value
  }
  return out
}

function decodePair(value?: string): string {
  if (!value) return ''
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function flag(pairs: Record<string, string>, key: string, fallback = false): boolean {
  if (pairs[key] === '1') return true
  if (pairs[key] === '0') return false
  return fallback
}

function normalizeTimezone(raw?: string): string {
  const value = raw?.trim() || FALLBACK.timezone
  return LEGACY_TZ[value] ?? value
}

function parseMeetingType(raw?: string): SchedulingMeetingType {
  if (raw === 'group' || raw === 'collective' || raw === 'round-robin') return raw
  return 'one-on-one'
}

function parseLocationType(raw?: string): NativeLocationType {
  if (raw === 'zoom' || raw === 'teams') return ''
  const allowed: NativeLocationType[] = [
    'google_meet',
    'in_person',
    'invitee_phone',
    'organizer_phone',
    'custom',
  ]
  return allowed.includes(raw as NativeLocationType) ? (raw as NativeLocationType) : ''
}

function legacySlug(pairs: Record<string, string>): string {
  const link = decodePair(pairs.link)
  if (!link) return FALLBACK.slug
  const match = link.match(/agenticforms\.app\/([^/?#]+)/i)
  return match?.[1] ?? FALLBACK.slug
}

export function parseSchedulingMeta(description?: string | null): SchedulingMeta {
  if (!description?.trim()) return { ...FALLBACK }
  const pairs = parsePairs(description)
  const providerRaw = (pairs.provider ?? '').toLowerCase()
  const provider: SchedulingProvider =
    providerRaw === 'calendly' ? 'calendly' : providerRaw === 'calcom' ? 'calcom' : 'native'
  const eventName = decodePair(pairs.event)
  const slug = decodePair(pairs.slug) || legacySlug(pairs)
  const isNative = provider === 'native'

  return {
    provider,
    durationLabel: decodePair(pairs.duration) || FALLBACK.durationLabel,
    timezone: normalizeTimezone(decodePair(pairs.tz)),
    url: decodePair(pairs.url),
    location: decodePair(pairs.location),
    eventName,
    prefillEmail: decodePair(pairs.prefillEmail),
    prefillName: decodePair(pairs.prefillName),
    prefillDate: decodePair(pairs.prefillDate),
    linked: pairs.linked === '0' ? false : pairs.linked === '1' ? true : Boolean(decodePair(pairs.url)),
    meetingType: parseMeetingType(decodePair(pairs.meetingType)),
    slug,
    locationType: parseLocationType(decodePair(pairs.locType)),
    organizer: decodePair(pairs.organizer),
    organizerId: decodePair(pairs.organizerId),
    hosts: decodePair(pairs.hosts),
    availabilitySchedule: decodePair(pairs.avail) || FALLBACK.availabilitySchedule,
    limitFutureBookings: flag(pairs, 'limitFuture', FALLBACK.limitFutureBookings),
    limitFutureMode: pairs.limitFutureMode === 'range' ? 'range' : 'days',
    limitFutureDays: Number(pairs.limitFutureDays) || FALLBACK.limitFutureDays,
    limitFutureStart: decodePair(pairs.limitFutureStart),
    limitFutureEnd: decodePair(pairs.limitFutureEnd),
    minNoticeEnabled: flag(pairs, 'minNotice', isNative ? true : FALLBACK.minNoticeEnabled),
    minNoticeHours: Number(pairs.minNoticeH) || FALLBACK.minNoticeHours,
    dailyEventLimitEnabled: flag(pairs, 'dailyLimit', FALLBACK.dailyEventLimitEnabled),
    dailyEventLimit: Number(pairs.dailyLimitN) || FALLBACK.dailyEventLimit,
    bufferEnabled: flag(pairs, 'buffer', FALLBACK.bufferEnabled),
    bufferBefore: decodePair(pairs.bufferBefore) || FALLBACK.bufferBefore,
    bufferAfter: decodePair(pairs.bufferAfter) || FALLBACK.bufferAfter,
    reminderEmailEnabled: flag(pairs, 'reminder', FALLBACK.reminderEmailEnabled),
    reminderMinutes: Number(pairs.reminderMin) || FALLBACK.reminderMinutes,
    calendarInviteEnabled: flag(pairs, 'calInvite', FALLBACK.calendarInviteEnabled),
    customizeGoogleEvent: flag(pairs, 'customGCal', FALLBACK.customizeGoogleEvent),
    googleEventTitle: decodePair(pairs.gEventTitle),
    googleEventDescription: decodePair(pairs.gEventDesc),
    startTimeIncrement: decodePair(pairs.increment) || FALLBACK.startTimeIncrement,
    bookOn: pairs.bookOn === 'on_submit' ? 'on_submit' : 'immediately',
    calendarConnected: flag(pairs, 'calConnected', FALLBACK.calendarConnected),
    calendarEmail: decodePair(pairs.calEmail),
    destinationCalendar: decodePair(pairs.destCal),
    conflictCalendars: decodePair(pairs.conflictCals),
    availabilitySchedules: decodePair(pairs.availJson),
    bookingButtonText: decodePair(pairs.bookBtn) || FALLBACK.bookingButtonText,
    bookingDescription: decodePair(pairs.bookDesc),
    avatarMode: pairs.avatarMode === 'custom' ? 'custom' : 'host',
    avatarCustomName: decodePair(pairs.avatarName),
    avatarImageUrl: decodePair(pairs.avatarImg),
    allowGuests: flag(pairs, 'allowGuests', FALLBACK.allowGuests),
    prefillEnabled: flag(pairs, 'prefill', FALLBACK.prefillEnabled),
    maxParticipants: Number(pairs.maxParticipants) || FALLBACK.maxParticipants,
    showRemainingSpots: flag(pairs, 'showSpots', FALLBACK.showRemainingSpots),
    additionalHostId: decodePair(pairs.coHost),
    roundRobinHosts: decodePair(pairs.rrHosts),
    locationScope: pairs.locScope === 'separate' ? 'separate' : 'same',
  }
}

function pushOptional(parts: string[], key: string, value: string | number | boolean | undefined) {
  if (value === undefined || value === null) return
  if (typeof value === 'boolean') {
    parts.push(`${key}=${value ? '1' : '0'}`)
    return
  }
  const text = String(value).trim()
  if (text) parts.push(`${key}=${encodeURIComponent(text)}`)
}

export function buildSchedulingMeta(meta: Partial<SchedulingMeta>): string {
  const merged: SchedulingMeta = { ...FALLBACK, ...meta }
  const parts = [
    `provider=${merged.provider}`,
    `duration=${encodeURIComponent(merged.durationLabel)}`,
    `tz=${encodeURIComponent(merged.timezone)}`,
  ]
  pushOptional(parts, 'url', merged.url)
  pushOptional(parts, 'location', merged.location)
  pushOptional(parts, 'event', merged.eventName)
  pushOptional(parts, 'prefillEmail', merged.prefillEmail)
  pushOptional(parts, 'prefillName', merged.prefillName)
  pushOptional(parts, 'prefillDate', merged.prefillDate)
  if (merged.linked === true) parts.push('linked=1')
  if (merged.linked === false) parts.push('linked=0')

  if (merged.provider === 'native') {
    pushOptional(parts, 'meetingType', merged.meetingType)
    pushOptional(parts, 'slug', merged.slug)
    if (merged.locationType) pushOptional(parts, 'locType', merged.locationType)
    pushOptional(parts, 'organizer', merged.organizer)
    pushOptional(parts, 'organizerId', merged.organizerId)
    pushOptional(parts, 'hosts', merged.hosts)
    pushOptional(parts, 'avail', merged.availabilitySchedule)
    parts.push(`limitFuture=${merged.limitFutureBookings ? '1' : '0'}`)
    if (merged.limitFutureBookings) {
      parts.push(`limitFutureMode=${merged.limitFutureMode}`)
      if (merged.limitFutureMode === 'days') {
        parts.push(`limitFutureDays=${merged.limitFutureDays}`)
      } else {
        pushOptional(parts, 'limitFutureStart', merged.limitFutureStart)
        pushOptional(parts, 'limitFutureEnd', merged.limitFutureEnd)
      }
    }
    parts.push(`minNotice=${merged.minNoticeEnabled ? '1' : '0'}`)
    if (merged.minNoticeEnabled) parts.push(`minNoticeH=${merged.minNoticeHours}`)
    parts.push(`dailyLimit=${merged.dailyEventLimitEnabled ? '1' : '0'}`)
    if (merged.dailyEventLimitEnabled) parts.push(`dailyLimitN=${merged.dailyEventLimit}`)
    parts.push(`buffer=${merged.bufferEnabled ? '1' : '0'}`)
    if (merged.bufferEnabled) {
      pushOptional(parts, 'bufferBefore', merged.bufferBefore)
      pushOptional(parts, 'bufferAfter', merged.bufferAfter)
    }
    parts.push(`reminder=${merged.reminderEmailEnabled ? '1' : '0'}`)
    if (merged.reminderEmailEnabled) parts.push(`reminderMin=${merged.reminderMinutes}`)
    parts.push(`calInvite=${merged.calendarInviteEnabled ? '1' : '0'}`)
    parts.push(`customGCal=${merged.customizeGoogleEvent ? '1' : '0'}`)
    if (merged.customizeGoogleEvent) {
      pushOptional(parts, 'gEventTitle', merged.googleEventTitle)
      pushOptional(parts, 'gEventDesc', merged.googleEventDescription)
    }
    pushOptional(parts, 'increment', merged.startTimeIncrement)
    parts.push(`bookOn=${merged.bookOn}`)
    parts.push(`calConnected=${merged.calendarConnected ? '1' : '0'}`)
    pushOptional(parts, 'calEmail', merged.calendarEmail)
    pushOptional(parts, 'destCal', merged.destinationCalendar)
    pushOptional(parts, 'conflictCals', merged.conflictCalendars)
    pushOptional(parts, 'availJson', merged.availabilitySchedules)
    pushOptional(parts, 'bookBtn', merged.bookingButtonText)
    pushOptional(parts, 'bookDesc', merged.bookingDescription)
    if (merged.avatarMode === 'custom') parts.push('avatarMode=custom')
    pushOptional(parts, 'avatarName', merged.avatarCustomName)
    pushOptional(parts, 'avatarImg', merged.avatarImageUrl)
    parts.push(`allowGuests=${merged.allowGuests ? '1' : '0'}`)
    parts.push(`prefill=${merged.prefillEnabled ? '1' : '0'}`)
    parts.push(`maxParticipants=${merged.maxParticipants}`)
    parts.push(`showSpots=${merged.showRemainingSpots ? '1' : '0'}`)
    pushOptional(parts, 'coHost', merged.additionalHostId)
    pushOptional(parts, 'rrHosts', merged.roundRobinHosts)
    if (merged.locationScope === 'separate') parts.push('locScope=separate')
  }

  return parts.join('|')
}

export function nativeShareUrl(slug: string): string {
  const clean = slug.trim() || 'rdv'
  return `https://agenticforms.app/${clean}`
}

export function durationMinutesFromLabel(label: string): number {
  const match = label.match(/(\d+)/)
  return match ? Number(match[1]) : 30
}

export function timezoneSelectValue(timezone: string): string {
  if (SCHEDULING_TIMEZONES.some((zone) => zone.id === timezone)) return timezone
  return FALLBACK.timezone
}

export function formatTimezoneOption(timezoneId: string, now = new Date()): string {
  const zone =
    SCHEDULING_TIMEZONES.find((item) => item.id === timezoneId) ?? SCHEDULING_TIMEZONES[0]
  try {
    const time = now.toLocaleTimeString('fr-FR', {
      timeZone: zone.id,
      hour: '2-digit',
      minute: '2-digit',
    })
    return `${zone.label} (${time})`
  } catch {
    return zone.label
  }
}

export function nativeLocationLabel(meta: SchedulingMeta): string {
  if (meta.locationType === 'in_person') {
    return meta.location.trim() || 'En personne'
  }
  if (meta.locationType === 'custom') {
    return meta.location.trim() || 'Personnalisé'
  }
  const match = NATIVE_LOCATION_OPTIONS.find((item) => item.id === meta.locationType)
  return match?.label ?? ''
}

export function isVideoLocation(type: NativeLocationType): boolean {
  return type === 'google_meet' || type === 'zoom' || type === 'teams'
}

export function isPhoneLocation(type: NativeLocationType): boolean {
  return type === 'invitee_phone' || type === 'organizer_phone'
}

export function isSchedulingSlotField(field: {
  uiComponent?: string | null
  settings?: { schedulingSlot?: boolean | null } | null
}): boolean {
  return field.uiComponent === 'scheduling_page' || field.settings?.schedulingSlot === true
}

/** Libellés IA / placeholders qui ne doivent jamais s’afficher pour un créneau. */
export function isBadSchedulingSlotLabel(label: string | null | undefined): boolean {
  const raw = (label ?? '').trim()
  if (!raw) return true
  if (/^Parlez-nous de\s*:/i.test(raw)) return true
  if (/^Votre réponse$/i.test(raw)) return true
  if (/^Type your question/i.test(raw)) return true
  return false
}

/**
 * Libellé affiché pour un champ créneau (page Revoir, listes, etc.).
 * Préfère le nom de l’événement / page, jamais un placeholder IA.
 */
export function schedulingSlotDisplayLabel(
  fieldLabel: string | null | undefined,
  page?: {
    title?: string | null
    navLabel?: string | null
    description?: string | null
  } | null,
): string {
  return schedulingPageReviewLabel(page, fieldLabel)
}

/** Libellé Revoir / listes pour une page planification (sans dépendre du champ créneau). */
export function schedulingPageReviewLabel(
  page?: {
    title?: string | null
    navLabel?: string | null
    description?: string | null
  } | null,
  fieldLabel?: string | null,
): string {
  const meta = parseSchedulingMeta(page?.description)
  const eventName = meta.eventName?.trim()
  if (eventName) return eventName
  const nav = page?.navLabel?.trim()
  if (nav) return nav
  const title = page?.title?.trim()
  if (title) return title
  const raw = (fieldLabel ?? '').trim()
  if (!isBadSchedulingSlotLabel(raw)) return raw
  return 'Planification'
}

export type SchedulingBookingAnswer = {
  label?: string
  startLabel?: string
  /** Instant ISO-8601 du début du créneau. */
  startAt?: string
  eventId?: string
  htmlLink?: string
  guestEmail?: string
  guestName?: string
}

const FRENCH_MONTHS: Record<string, number> = {
  janvier: 0,
  février: 1,
  fevrier: 1,
  mars: 2,
  avril: 3,
  mai: 4,
  juin: 5,
  juillet: 6,
  août: 7,
  aout: 7,
  septembre: 8,
  octobre: 9,
  novembre: 10,
  décembre: 11,
  decembre: 11,
}

/** Parse « 20 août 2026 à 07:30 » (label backend FR). */
function parseFrenchStartLabel(startLabel: string): Date | null {
  const match = startLabel
    .trim()
    .match(/^(\d{1,2})\s+([A-Za-zÀ-ÿ]+)\s+(\d{4})\s+à\s+(\d{1,2}):(\d{2})$/i)
  if (!match) return null
  const day = Number(match[1])
  const month = FRENCH_MONTHS[match[2].toLowerCase()]
  const year = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  if (month == null || !Number.isFinite(day) || !Number.isFinite(year)) return null
  const date = new Date(year, month, day, hour, minute, 0, 0)
  return Number.isNaN(date.getTime()) ? null : date
}

export function parseSchedulingBookingAnswer(raw: string): SchedulingBookingAnswer | null {
  const trimmed = raw.trim()
  if (!trimmed.startsWith('{')) return null
  try {
    const parsed = JSON.parse(trimmed) as unknown
    if (!parsed || typeof parsed !== 'object') return null
    const node = parsed as Record<string, unknown>
    const label = typeof node.label === 'string' ? node.label.trim() : ''
    const startLabel = typeof node.startLabel === 'string' ? node.startLabel.trim() : ''
    const startAt = typeof node.startAt === 'string' ? node.startAt.trim() : ''
    const eventId = typeof node.eventId === 'string' ? node.eventId.trim() : ''
    if (!label && !startLabel && !eventId && !startAt) return null
    return {
      label: label || undefined,
      startLabel: startLabel || undefined,
      startAt: startAt || undefined,
      eventId: eventId || undefined,
      htmlLink: typeof node.htmlLink === 'string' ? node.htmlLink : undefined,
      guestEmail: typeof node.guestEmail === 'string' ? node.guestEmail : undefined,
      guestName: typeof node.guestName === 'string' ? node.guestName : undefined,
    }
  } catch {
    return null
  }
}

/** Instant de début du créneau, ou null si inconnu. */
export function schedulingBookingStartDate(raw: string): Date | null {
  const booking = parseSchedulingBookingAnswer(raw)
  if (!booking) return null
  if (booking.startAt) {
    const fromIso = new Date(booking.startAt)
    if (!Number.isNaN(fromIso.getTime())) return fromIso
  }
  if (booking.startLabel) return parseFrenchStartLabel(booking.startLabel)
  return null
}

export function isSchedulingBookingInPast(raw: string, now: Date = new Date()): boolean {
  const start = schedulingBookingStartDate(raw)
  if (!start) return false
  return start.getTime() <= now.getTime()
}

/** Affichage lisible d’un créneau réservé (Résultats / CSV). */
export function formatSchedulingBookingDisplay(raw: string): string | null {
  const booking = parseSchedulingBookingAnswer(raw)
  if (!booking) return null
  return booking.label || booking.startLabel || null
}

export type NativeSchedulingSetupResult = {
  meetingType: SchedulingMeetingType
  eventName: string
  slug: string
  durationLabel: string
  location: string
  locationType: NativeLocationType
  organizer: string
  organizerId: string
  hosts: string
  additionalHostId: string
  roundRobinHosts: string
}

export function schedulingHostLabel(fullName: string | null | undefined, email: string): string {
  return fullName?.trim() || email
}

export type RoundRobinHost = {
  userId: string
  name: string
  priority: number
  locationType?: NativeLocationType
  location?: string
}

export const HOST_PRIORITY_OPTIONS = [
  { id: 0, label: 'Aucune priorité' },
  { id: 1, label: 'La plus basse (1)' },
  { id: 2, label: 'Basse (2)' },
  { id: 3, label: 'Moyenne (3)' },
  { id: 4, label: 'Haute (4)' },
  { id: 5, label: 'La plus haute (5)' },
] as const

export function parseRoundRobinHosts(raw: string): RoundRobinHost[] {
  if (!raw.trim()) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    const hosts: RoundRobinHost[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue
      const row = item as Partial<RoundRobinHost>
      if (!row.userId) continue
      const host: RoundRobinHost = {
        userId: String(row.userId),
        name: String(row.name ?? ''),
        priority: Number(row.priority) || 0,
      }
      if (row.locationType) host.locationType = row.locationType
      if (row.location) host.location = row.location
      hosts.push(host)
    }
    return hosts
  } catch {
    return []
  }
}

export function stringifyRoundRobinHosts(hosts: RoundRobinHost[]): string {
  return hosts.length ? JSON.stringify(hosts) : ''
}

export function hostPriorityLabel(priority: number): string {
  return HOST_PRIORITY_OPTIONS.find((item) => item.id === priority)?.label ?? 'Aucune priorité'
}
