import { apiRequest } from './client'
import type { SchedulingMeta } from '../components/builder/scheduling/schedulingMeta'
import { durationMinutesFromLabel } from '../components/builder/scheduling/schedulingMeta'

export type GoogleCalendarStatus = {
  configured: boolean
  connected: boolean
  email: string | null
}

export type GoogleCalendarItem = {
  id: string
  summary: string
  primary: boolean
}

export type GoogleCalendarDaySlots = {
  date: string
  slots: string[]
}

export type GoogleCalendarAvailability = {
  calendarConnected: boolean
  days: GoogleCalendarDaySlots[]
}

export const GOOGLE_CALENDAR_OAUTH_MESSAGE = 'google-calendar-oauth'

export type GoogleCalendarOAuthResult = {
  ok: boolean
  error?: string
}

export function getGoogleCalendarStatus(): Promise<GoogleCalendarStatus> {
  return apiRequest<GoogleCalendarStatus>('/v1/integrations/google-calendar')
}

export function listGoogleCalendars(): Promise<{ calendars: GoogleCalendarItem[] }> {
  return apiRequest<{ calendars: GoogleCalendarItem[] }>('/v1/integrations/google-calendar/calendars')
}

export function disconnectGoogleCalendar(): Promise<void> {
  return apiRequest<void>('/v1/integrations/google-calendar', { method: 'DELETE' })
}

export type GoogleCalendarAvailabilityRequest = {
  timezone: string
  durationMinutes: number
  incrementMinutes: number
  minNoticeEnabled: boolean
  minNoticeHours: number
  bufferEnabled: boolean
  bufferBefore: string
  bufferAfter: string
  limitFutureBookings: boolean
  limitFutureMode: string
  limitFutureDays: number
  limitFutureStart: string
  limitFutureEnd: string
  availabilitySchedulesJson: string
  availabilityScheduleId: string
  calendarId: string
  fromDate: string
  toDate: string
}

export type GoogleCalendarBookResult = {
  eventId: string | null
  htmlLink: string | null
  meetLink: string | null
  startLabel: string
  /** Instant ISO-8601 du début du créneau (ex. 2026-08-20T05:30:00Z). */
  startAt?: string | null
}

export function fetchGoogleCalendarAvailability(
  body: GoogleCalendarAvailabilityRequest,
  options?: { formId?: number },
): Promise<GoogleCalendarAvailability> {
  const path = options?.formId
    ? `/v1/public/forms/${options.formId}/scheduling/availability`
    : '/v1/integrations/google-calendar/availability'
  return apiRequest<GoogleCalendarAvailability>(path, {
    method: 'POST',
    body,
    auth: !options?.formId,
  })
}

export type GuestInvitePayload = {
  email: string
  name?: string
}

export function bookGoogleCalendarEvent(
  payload: {
    date: string
    startTime: string
    guestEmail: string
    guestName: string
    guestInvites?: GuestInvitePayload[]
    title: string
    description: string
    location: string
    locationType: string
    sendCalendarInvite?: boolean
    reminderMinutes?: number
    previousEventId?: string
    availability: GoogleCalendarAvailabilityRequest
  },
  options?: { formId?: number; authFormId?: number },
): Promise<GoogleCalendarBookResult> {
  if (options?.formId) {
    return apiRequest<GoogleCalendarBookResult>(
      `/v1/public/forms/${options.formId}/scheduling/book`,
      { method: 'POST', body: payload, auth: false },
    )
  }
  const query = options?.authFormId ? `?formId=${options.authFormId}` : ''
  return apiRequest<GoogleCalendarBookResult>(
    `/v1/integrations/google-calendar/events${query}`,
    { method: 'POST', body: payload, auth: true },
  )
}

export function modifyGoogleCalendarEvent(
  formId: number,
  oldEventId: string,
  payload: {
    date: string
    startTime: string
    guestEmail: string
    guestName: string
    guestInvites?: GuestInvitePayload[]
    title: string
    description: string
    location: string
    locationType: string
    sendCalendarInvite?: boolean
    reminderMinutes?: number
    availability: GoogleCalendarAvailabilityRequest
  },
): Promise<GoogleCalendarBookResult> {
  return apiRequest<GoogleCalendarBookResult>(
    `/v1/public/forms/${formId}/scheduling/events/${encodeURIComponent(oldEventId)}/modify`,
    { method: 'POST', body: payload, auth: false },
  )
}

export type PublicSchedulingEvent = {
  guestEmail: string | null
  guestName: string | null
  guestInvites: GuestInvitePayload[]
  date: string | null
  startTime: string | null
  startLabel: string | null
}

export function fetchPublicSchedulingEvent(
  formId: number,
  eventId: string,
  calendarId?: string,
): Promise<PublicSchedulingEvent> {
  const params = calendarId ? `?calendarId=${encodeURIComponent(calendarId)}` : ''
  return apiRequest<PublicSchedulingEvent>(
    `/v1/public/forms/${formId}/scheduling/events/${encodeURIComponent(eventId)}${params}`,
    { method: 'GET', auth: false },
  )
}

export function cancelGoogleCalendarEvent(
  formId: number,
  eventId: string,
  calendarId?: string,
): Promise<void> {
  const params = calendarId ? `?calendarId=${encodeURIComponent(calendarId)}` : ''
  return apiRequest<void>(
    `/v1/public/forms/${formId}/scheduling/events/${encodeURIComponent(eventId)}${params}`,
    { method: 'DELETE', auth: false },
  )
}

export type GoogleCalendarBooking = {
  eventId: string
  summary: string
  start: string
  end: string
  htmlLink: string | null
  guestEmail?: string
  guestName?: string
}

export function fetchGoogleCalendarBookings(
  calendarId?: string,
): Promise<GoogleCalendarBooking[]> {
  const params = calendarId ? `?calendarId=${encodeURIComponent(calendarId)}` : ''
  return apiRequest<GoogleCalendarBooking[]>(
    `/v1/integrations/google-calendar/bookings${params}`,
    { method: 'GET', auth: true },
  )
}

export function rescheduleGoogleCalendarEvent(
  eventId: string,
  params: {
    date: string
    startTime: string
    durationMinutes: number
    timezone: string
    calendarId?: string
  },
): Promise<GoogleCalendarBookResult> {
  const query = new URLSearchParams({
    date: params.date,
    startTime: params.startTime,
    durationMinutes: String(params.durationMinutes),
    timezone: params.timezone,
  })
  if (params.calendarId) query.set('calendarId', params.calendarId)
  return apiRequest<GoogleCalendarBookResult>(
    `/v1/integrations/google-calendar/events/${encodeURIComponent(eventId)}/reschedule?${query}`,
    { method: 'POST', auth: true },
  )
}

export function cancelGoogleCalendarEventAuth(
  eventId: string,
  calendarId?: string,
  notify = false,
): Promise<void> {
  const query = new URLSearchParams()
  if (calendarId) query.set('calendarId', calendarId)
  if (notify) query.set('notify', 'true')
  const qs = query.toString()
  return apiRequest<void>(
    `/v1/integrations/google-calendar/events/${encodeURIComponent(eventId)}${qs ? `?${qs}` : ''}`,
    { method: 'DELETE', auth: true },
  )
}

function incrementMinutesFromMeta(meta: SchedulingMeta): number {
  const raw = meta.startTimeIncrement.trim()
  if (raw === 'custom') {
    return durationMinutesFromLabel(meta.durationLabel)
  }
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 30
}

export function buildAvailabilityRequestFromMeta(
  meta: SchedulingMeta,
  fromDate: string,
  toDate: string,
): GoogleCalendarAvailabilityRequest {
  return {
    timezone: meta.timezone,
    durationMinutes: durationMinutesFromLabel(meta.durationLabel),
    incrementMinutes: incrementMinutesFromMeta(meta),
    minNoticeEnabled: meta.minNoticeEnabled,
    minNoticeHours: meta.minNoticeHours,
    bufferEnabled: meta.bufferEnabled,
    bufferBefore: meta.bufferBefore,
    bufferAfter: meta.bufferAfter,
    limitFutureBookings: meta.limitFutureBookings,
    limitFutureMode: meta.limitFutureMode,
    limitFutureDays: meta.limitFutureDays,
    limitFutureStart: meta.limitFutureStart,
    limitFutureEnd: meta.limitFutureEnd,
    availabilitySchedulesJson: meta.availabilitySchedules,
    availabilityScheduleId: meta.availabilitySchedule,
    calendarId: meta.destinationCalendar || meta.calendarEmail || 'primary',
    fromDate,
    toDate,
  }
}

export function googleCalendarOAuthErrorMessage(code?: string | null): string {
  switch (code) {
    case 'not_configured':
      return 'Google Calendar n’est pas encore configuré. Ajoutez GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET, puis redémarrez le backend.'
    case 'popup_blocked':
      return 'Autorisez les pop-ups pour connecter Google Calendar.'
    case 'cancelled':
    case 'access_denied':
      return 'Connexion Google Calendar annulée.'
    case 'oauth_failed':
      return 'Impossible de connecter Google Calendar. Réessayez.'
    default:
      return 'Impossible de connecter Google Calendar. Réessayez.'
  }
}

export function startGoogleCalendarOAuth(options?: { switchAccount?: boolean }): Promise<GoogleCalendarOAuthResult> {
  return new Promise((resolve) => {
    const authorizePath = options?.switchAccount
      ? '/api/v1/integrations/google-calendar/authorize?switch=1'
      : '/api/v1/integrations/google-calendar/authorize'
    const popup = window.open(
      authorizePath,
      'google-calendar-oauth',
      'popup=yes,width=520,height=740,menubar=no,toolbar=no,status=no',
    )
    if (!popup) {
      resolve({ ok: false, error: 'popup_blocked' })
      return
    }

    let settled = false
    const timer = window.setInterval(() => {
      if (popup.closed) {
        finish({ ok: false, error: 'cancelled' })
      }
    }, 400)

    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return
      const data = event.data as { type?: string; ok?: boolean; error?: string } | null
      if (!data || data.type !== GOOGLE_CALENDAR_OAUTH_MESSAGE) return
      finish({ ok: Boolean(data.ok), error: data.error })
    }

    function finish(result: GoogleCalendarOAuthResult) {
      if (settled) return
      settled = true
      window.clearInterval(timer)
      window.removeEventListener('message', onMessage)
      resolve(result)
    }

    window.addEventListener('message', onMessage)
  })
}
