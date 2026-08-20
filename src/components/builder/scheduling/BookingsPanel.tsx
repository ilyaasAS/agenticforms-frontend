import { useCallback, useEffect, useState } from 'react'
import {
  cancelGoogleCalendarEventAuth,
  fetchGoogleCalendarBookings,
  type GoogleCalendarBooking,
} from '../../../api/googleCalendarApi'
import { toUserFacingErrorMessage } from '../../../api/client'

export function BookingsPanel({ calendarId }: { calendarId?: string }) {
  const [bookings, setBookings] = useState<GoogleCalendarBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchGoogleCalendarBookings(calendarId)
      setBookings(data)
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [calendarId])

  useEffect(() => {
    void load()
  }, [load])

  async function handleCancel(eventId: string) {
    if (!confirm('Annuler cette réservation ?')) return
    setCancelling(eventId)
    try {
      await cancelGoogleCalendarEventAuth(eventId, calendarId)
      setBookings((prev) => prev.filter((b) => b.eventId !== eventId))
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setCancelling(null)
    }
  }

  function formatDateTime(iso: string): string {
    try {
      return new Date(iso).toLocaleString('fr-FR', {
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

  if (loading) {
    return <p className="py-4 text-center text-sm text-slate-400">Chargement…</p>
  }

  if (error) {
    return (
      <div className="py-4 text-center">
        <p className="text-sm text-red-500">{error}</p>
        <button
          onClick={() => void load()}
          className="mt-2 text-xs text-indigo-600 hover:underline"
        >
          Réessayer
        </button>
      </div>
    )
  }

  if (bookings.length === 0) {
    return <p className="py-4 text-center text-sm text-slate-400">Aucune réservation à venir.</p>
  }

  return (
    <div className="space-y-2">
      {bookings.map((booking) => (
        <div
          key={booking.eventId}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-800">
                {booking.summary || 'Rendez-vous'}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{formatDateTime(booking.start)}</p>
              {booking.guestEmail && (
                <p className="mt-0.5 truncate text-xs text-slate-400">
                  {booking.guestName ? `${booking.guestName} · ` : ''}
                  {booking.guestEmail}
                </p>
              )}
            </div>
            <button
              onClick={() => void handleCancel(booking.eventId)}
              disabled={cancelling === booking.eventId}
              className="shrink-0 rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              {cancelling === booking.eventId ? '…' : 'Annuler'}
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
