import { mockUser } from '../accountData'

type SchedulingEditorViewProps = {
  meetingTitle: string
  durationLabel: string
  timezone: string
  onTimezoneChange: (value: string) => void
}

const WEEKDAYS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.']

function buildJuly2026Days() {
  // July 2026 starts on Wednesday
  const startOffset = 2
  const daysInMonth = 31
  const cells: Array<number | null> = []
  for (let i = 0; i < startOffset; i += 1) cells.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(day)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export function SchedulingEditorView({
  meetingTitle,
  durationLabel,
  timezone,
  onTimezoneChange,
}: SchedulingEditorViewProps) {
  const days = buildJuly2026Days()
  const organizerName = `${mockUser.firstName} ${mockUser.lastName.toUpperCase()}`

  return (
    <div className="w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="grid gap-6 md:grid-cols-[1fr_1.2fr]">
        <div className="space-y-5">
          <h2 className="text-2xl font-semibold text-slate-900">{meetingTitle}</h2>

          <div className="flex items-center gap-3 text-sm text-slate-600">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
              {mockUser.firstName[0]}
            </span>
            <span>Organisateur</span>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-600">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100">📅</span>
            <span>{durationLabel}</span>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">Fuseau horaire</label>
            <select
              value={timezone}
              onChange={(event) => onTimezoneChange(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-800 outline-none"
            >
              <option>Paris (GMT+02)</option>
              <option>Londres (GMT+01)</option>
              <option>New York (GMT-04)</option>
              <option>UTC</option>
            </select>
          </div>
        </div>

        <div className="relative rounded-xl border border-slate-200 p-4">
          <div className="mb-3 flex items-center justify-between">
            <button type="button" className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-50">
              ‹
            </button>
            <p className="text-sm font-semibold text-slate-800">juillet 2026</p>
            <button type="button" className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-50">
              ›
            </button>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-400">
            {WEEKDAYS.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, index) => (
              <span
                key={`${day}-${index}`}
                className={`flex h-9 items-center justify-center rounded-lg text-sm ${
                  day ? 'text-slate-700 hover:bg-slate-50' : 'text-transparent'
                }`}
              >
                {day ?? '.'}
              </span>
            ))}
          </div>

          <div className="absolute inset-x-4 top-1/2 z-10 -translate-y-1/2 rounded-xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
            <div className="flex items-start gap-2">
              <span className="text-lg" aria-hidden="true">
                ⚠️
              </span>
              <div>
                <p className="text-sm font-semibold text-amber-900">Calendrier non connecté</p>
                <p className="mt-1 text-xs leading-relaxed text-amber-800">
                  Les utilisateurs suivants doivent connecter leurs calendriers :{' '}
                  <span className="font-semibold">{organizerName}</span>.
                </p>
                <p className="mt-2 text-xs text-amber-700">
                  Demandez-leur de connecter leurs calendriers et d’accorder l’accès.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function parseSchedulingMeta(description?: string | null) {
  const fallback = {
    durationLabel: '30 minutes',
    timezone: 'Paris (GMT+02)',
  }
  if (!description) return fallback
  const match = description.match(/duration=([^|]+)\|tz=([^|]+)/)
  if (!match) return fallback
  return {
    durationLabel: match[1],
    timezone: match[2],
  }
}

export function buildSchedulingMeta(durationLabel: string, timezone: string) {
  return `duration=${durationLabel}|tz=${timezone}`
}
