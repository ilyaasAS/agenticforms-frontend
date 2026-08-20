export const WEEK_DAYS = [
  { id: 'mon', label: 'Lun' },
  { id: 'tue', label: 'Mar' },
  { id: 'wed', label: 'Mer' },
  { id: 'thu', label: 'Jeu' },
  { id: 'fri', label: 'Ven' },
  { id: 'sat', label: 'Sam' },
  { id: 'sun', label: 'Dim' },
] as const

export type WeekDayId = (typeof WEEK_DAYS)[number]['id']

export type AvailabilitySlot = {
  start: string
  end: string
}

export type AvailabilityDay = {
  enabled: boolean
  slots: AvailabilitySlot[]
}

export type AvailabilitySchedule = {
  id: string
  name: string
  timezone: string
  isDefault: boolean
  days: Record<WeekDayId, AvailabilityDay>
}

function defaultDay(enabled: boolean): AvailabilityDay {
  return { enabled, slots: [{ start: '09:00', end: '17:00' }] }
}

export function defaultWorkingHoursSchedule(): AvailabilitySchedule {
  return {
    id: 'working_hours',
    name: 'Heures de bureau',
    timezone: 'Europe/Paris',
    isDefault: true,
    days: {
      mon: defaultDay(true),
      tue: defaultDay(true),
      wed: defaultDay(true),
      thu: defaultDay(true),
      fri: defaultDay(true),
      sat: defaultDay(false),
      sun: defaultDay(false),
    },
  }
}

export function emptyAvailabilityDay(): AvailabilityDay {
  return defaultDay(true)
}

function isWeekDayId(value: string): value is WeekDayId {
  return WEEK_DAYS.some((day) => day.id === value)
}

function parseDay(raw: unknown): AvailabilityDay {
  if (!raw || typeof raw !== 'object') return defaultDay(false)
  const row = raw as Partial<AvailabilityDay>
  const slots = Array.isArray(row.slots)
    ? row.slots
        .filter((slot): slot is AvailabilitySlot => Boolean(slot?.start && slot?.end))
        .map((slot) => ({ start: String(slot.start), end: String(slot.end) }))
    : []
  return {
    enabled: Boolean(row.enabled),
    slots: slots.length ? slots : [{ start: '09:00', end: '17:00' }],
  }
}

export function parseAvailabilitySchedules(raw: string): AvailabilitySchedule[] {
  if (!raw.trim()) return [defaultWorkingHoursSchedule()]
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed) || parsed.length === 0) return [defaultWorkingHoursSchedule()]
    const schedules: AvailabilitySchedule[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue
      const row = item as Partial<AvailabilitySchedule>
      if (!row.id || !row.name) continue
      const days = { ...defaultWorkingHoursSchedule().days }
      if (row.days && typeof row.days === 'object') {
        for (const [key, value] of Object.entries(row.days)) {
          if (isWeekDayId(key)) days[key] = parseDay(value)
        }
      }
      schedules.push({
        id: String(row.id),
        name: String(row.name),
        timezone: String(row.timezone || 'Europe/Paris'),
        isDefault: Boolean(row.isDefault),
        days,
      })
    }
    if (!schedules.length) return [defaultWorkingHoursSchedule()]
    if (!schedules.some((item) => item.isDefault)) schedules[0].isDefault = true
    return schedules
  } catch {
    return [defaultWorkingHoursSchedule()]
  }
}

export function stringifyAvailabilitySchedules(schedules: AvailabilitySchedule[]): string {
  return JSON.stringify(schedules)
}

export function cloneSchedule(schedule: AvailabilitySchedule, name: string): AvailabilitySchedule {
  return {
    ...schedule,
    id: `sched_${Date.now()}`,
    name,
    isDefault: false,
    days: WEEK_DAYS.reduce(
      (acc, day) => {
        const current = schedule.days[day.id]
        acc[day.id] = {
          enabled: current.enabled,
          slots: current.slots.map((slot) => ({ ...slot })),
        }
        return acc
      },
      {} as Record<WeekDayId, AvailabilityDay>,
    ),
  }
}
