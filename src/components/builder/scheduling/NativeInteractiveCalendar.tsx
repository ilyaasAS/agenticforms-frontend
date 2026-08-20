import { useEffect, useMemo, useState } from 'react'
import {
  buildAvailabilityRequestFromMeta,
  fetchGoogleCalendarAvailability,
  type GoogleCalendarDaySlots,
} from '../../../api/googleCalendarApi'
import type { SchedulingMeta } from './schedulingMeta'

const WEEKDAYS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.']

function monthLabel(year: number, month: number) {
  return new Date(year, month, 1).toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  })
}

function buildMonthCells(year: number, month: number) {
  const first = new Date(year, month, 1)
  const startOffset = (first.getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: Array<number | null> = []
  for (let i = 0; i < startOffset; i += 1) cells.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(day)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

function formatSlotLabel(time: string, timezone: string, date: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const instant = new Date(`${date}T00:00:00`)
  instant.setHours(hours, minutes, 0, 0)
  return instant.toLocaleTimeString('fr-FR', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatSelectedDate(date: string, timezone: string): string {
  const parsed = new Date(`${date}T12:00:00`)
  return parsed.toLocaleDateString('fr-FR', {
    timeZone: timezone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

type NativeInteractiveCalendarProps = {
  meta: SchedulingMeta
  selectedDate: string | null
  selectedSlot: string | null
  onSelectDate: (date: string | null) => void
  onSelectSlot: (slot: string | null) => void
  formId?: number
}

export function NativeInteractiveCalendar({
  meta,
  selectedDate,
  selectedSlot,
  onSelectDate,
  onSelectSlot,
  formId,
}: NativeInteractiveCalendarProps) {
  const now = useMemo(() => new Date(), [])
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() })
  const [days, setDays] = useState<GoogleCalendarDaySlots[]>([])
  const [loading, setLoading] = useState(false)

  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate()
  const fromDate = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-01`
  const toDate = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`
  const cells = buildMonthCells(cursor.year, cursor.month)
  const slotsByDate = useMemo(
    () => new Map(days.map((day) => [day.date, day.slots])),
    [days],
  )

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void fetchGoogleCalendarAvailability(
      buildAvailabilityRequestFromMeta(meta, fromDate, toDate),
      formId ? { formId } : undefined,
    )
      .then((response) => {
        if (cancelled) return
        setDays(response.days)
      })
      .catch(() => {
        if (cancelled) return
        setDays([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [
    meta.timezone,
    meta.durationLabel,
    meta.startTimeIncrement,
    meta.minNoticeEnabled,
    meta.minNoticeHours,
    meta.bufferEnabled,
    meta.bufferBefore,
    meta.bufferAfter,
    meta.limitFutureBookings,
    meta.limitFutureMode,
    meta.limitFutureDays,
    meta.limitFutureStart,
    meta.limitFutureEnd,
    meta.availabilitySchedules,
    meta.availabilitySchedule,
    meta.destinationCalendar,
    meta.calendarEmail,
    meta.calendarConnected,
    formId,
    fromDate,
    toDate,
  ])

  useEffect(() => {
    const firstAvailable = days.find((day) => day.slots.length > 0)?.date ?? null
    if (!selectedDate && firstAvailable) {
      onSelectDate(firstAvailable)
    }
    if (selectedDate && !slotsByDate.get(selectedDate)?.length) {
      onSelectDate(firstAvailable)
      onSelectSlot(null)
    }
  }, [days, onSelectDate, onSelectSlot, selectedDate, slotsByDate])

  const selectedSlots = selectedDate ? slotsByDate.get(selectedDate) ?? [] : []

  return (
    <div className="grid gap-5 md:grid-cols-[minmax(280px,1fr)_minmax(0,0.85fr)]">
      <div className="min-w-0 px-1">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[15px] font-medium capitalize text-slate-700">
            {monthLabel(cursor.year, cursor.month)}
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setCursor((current) => {
                  const date = new Date(current.year, current.month - 1, 1)
                  return { year: date.getFullYear(), month: date.getMonth() }
                })
              }
              className="rounded-md px-1.5 py-0.5 text-lg text-slate-400 hover:bg-slate-50"
              aria-label="Mois précédent"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() =>
                setCursor((current) => {
                  const date = new Date(current.year, current.month + 1, 1)
                  return { year: date.getFullYear(), month: date.getMonth() }
                })
              }
              className="rounded-md px-1.5 py-0.5 text-lg text-slate-400 hover:bg-slate-50"
              aria-label="Mois suivant"
            >
              ›
            </button>
          </div>
        </div>

        <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium uppercase tracking-wide text-slate-400">
          {WEEKDAYS.map((day) => (
            <span key={day} className="py-1">
              {day}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-x-4 gap-y-3">
          {cells.map((day, index) => {
            if (!day) {
              return (
                <span key={`empty-${index}`} className="flex h-11 items-center justify-center" />
              )
            }
            const iso = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            const available = (slotsByDate.get(iso)?.length ?? 0) > 0
            const selected = selectedDate === iso
            return (
              <span key={iso} className="flex h-11 items-center justify-center">
                <button
                  type="button"
                  disabled={!available}
                  onClick={() => {
                    onSelectDate(iso)
                    onSelectSlot(null)
                  }}
                  className={`flex size-9 items-center justify-center rounded-full text-[13px] transition ${
                    selected
                      ? 'bg-slate-900 font-semibold text-white'
                      : available
                        ? 'font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100'
                        : 'cursor-not-allowed text-slate-300'
                  }`}
                >
                  {day}
                </button>
              </span>
            )
          })}
        </div>
        {loading ? <p className="mt-3 text-xs text-slate-400">Chargement des créneaux…</p> : null}
      </div>

      <div className="min-h-[280px] rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-3">
        {selectedDate ? (
          <>
            <p className="text-sm font-medium capitalize text-slate-800">
              {formatSelectedDate(selectedDate, meta.timezone)}
            </p>
            <div className="mt-3 max-h-[320px] space-y-2 overflow-y-auto pr-1">
              {selectedSlots.length ? (
                selectedSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => onSelectSlot(slot)}
                    className={`w-full rounded-full border px-4 py-2.5 text-sm font-medium transition ${
                      selectedSlot === slot
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    {formatSlotLabel(slot, meta.timezone, selectedDate)}
                  </button>
                ))
              ) : (
                <p className="text-sm text-slate-500">Aucun créneau disponible ce jour-là.</p>
              )}
            </div>
          </>
        ) : (
          <p className="pt-8 text-center text-sm text-slate-500">Sélectionnez une date disponible.</p>
        )}
      </div>
    </div>
  )
}
