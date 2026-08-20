import { useMemo, useState } from 'react'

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

type SchedulingCalendarPreviewProps = {
  showConnect?: boolean
  onConnectCalendly?: () => void
}

export function SchedulingCalendarPreview({
  showConnect = false,
  onConnectCalendly,
}: SchedulingCalendarPreviewProps) {
  const now = useMemo(() => new Date(), [])
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() })
  const days = buildMonthCells(cursor.year, cursor.month)
  const today =
    cursor.year === now.getFullYear() && cursor.month === now.getMonth() ? now.getDate() : null

  return (
    <div className="relative">
      <div className="mb-3 flex items-center justify-end gap-2">
        <p className="mr-auto text-[15px] font-medium capitalize text-slate-700">
          {monthLabel(cursor.year, cursor.month)}
        </p>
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

      <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium uppercase tracking-wide text-slate-400">
        {WEEKDAYS.map((day) => (
          <span key={day} className="py-1">
            {day}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day, index) => (
          <span
            key={`${day}-${index}`}
            className={`flex h-10 items-center justify-center text-sm ${
              day === today
                ? 'font-semibold text-[#2563eb]'
                : day
                  ? 'text-slate-600'
                  : 'text-transparent'
            }`}
          >
            {day ?? '.'}
          </span>
        ))}
      </div>

      {showConnect ? (
        <div className="absolute inset-0 flex items-center justify-center bg-white/55">
          <button
            type="button"
            onClick={onConnectCalendly}
            className="inline-flex items-center gap-2 rounded-lg bg-[#006BFF] px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-[#0056d6]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
              <rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth="1.8" />
              <path d="M4 9h16M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            Connecter Calendly
          </button>
        </div>
      ) : null}
    </div>
  )
}
