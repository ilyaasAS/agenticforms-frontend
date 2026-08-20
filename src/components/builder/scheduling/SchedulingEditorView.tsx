import { Globe, Settings } from 'lucide-react'
import { CalendlyEmbed } from './CalendlyEmbed'
import { NativeSchedulingEditorView, type NativeBookingField } from './NativeSchedulingEditorView'
import { SchedulingCalendarPreview } from './SchedulingCalendarPreview'
import {
  SCHEDULING_TIMEZONES,
  formatTimezoneOption,
  timezoneSelectValue,
  type SchedulingMeta,
} from './schedulingMeta'

type SchedulingEditorViewProps = {
  meta: SchedulingMeta
  fieldConnected: boolean
  organizerLabel: string
  onTimezoneChange: (value: string) => void
  onOpenSettings: () => void
  nativeViewMode?: 'event' | 'booking'
  nativeBookingFields?: NativeBookingField[]
  nativeSelectedFieldId?: number | null
  onNativeSelectField?: (fieldId: number) => void
  onNativeEnterBooking?: () => void
  onNativeEnterEvent?: () => void
}

function TimezoneRow({
  timezone,
  onChange,
}: {
  timezone: string
  onChange: (value: string) => void
}) {
  const selected = timezoneSelectValue(timezone)
  return (
    <div className="mt-6 flex items-center gap-2 text-sm text-slate-500">
      <Globe size={16} strokeWidth={2} className="shrink-0 text-slate-400" aria-hidden />
      <span className="shrink-0">Fuseau horaire</span>
      <select
        value={selected}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-0 flex-1 cursor-pointer border-0 bg-transparent py-1 text-sm text-slate-700 outline-none"
      >
        {SCHEDULING_TIMEZONES.map((zone) => (
          <option key={zone.id} value={zone.id}>
            {formatTimezoneOption(zone.id)}
          </option>
        ))}
      </select>
    </div>
  )
}

export function SchedulingEditorView({
  meta,
  fieldConnected,
  organizerLabel,
  onTimezoneChange,
  onOpenSettings,
  nativeViewMode = 'event',
  nativeBookingFields,
  nativeSelectedFieldId,
  onNativeSelectField,
  onNativeEnterBooking,
  onNativeEnterEvent,
}: SchedulingEditorViewProps) {
  if (meta.provider === 'native') {
    return (
      <NativeSchedulingEditorView
        meta={meta}
        organizerLabel={organizerLabel}
        viewMode={nativeViewMode}
        bookingFields={nativeBookingFields}
        selectedFieldId={nativeSelectedFieldId}
        onSelectField={onNativeSelectField}
        onEnterBooking={onNativeEnterBooking}
        onEnterEvent={onNativeEnterEvent}
      />
    )
  }

  return (
    <div className="relative w-full max-w-[440px] rounded-2xl bg-white px-8 py-8 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
      <button
        type="button"
        onClick={onOpenSettings}
        aria-label="Paramètres Calendly"
        className="absolute -right-3 top-6 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm hover:bg-slate-50"
      >
        <Settings size={16} strokeWidth={2} />
      </button>

      {fieldConnected && meta.url ? (
        <CalendlyEmbed url={meta.url} interactive={false} minHeight={560} />
      ) : fieldConnected ? (
        <>
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[11px] text-white">
              ✓
            </span>
            Calendly connecté
          </div>
          <h2 className="mb-4 text-center text-lg font-medium text-slate-400">
            Choisissez un jour
          </h2>
          <SchedulingCalendarPreview />
          <TimezoneRow timezone={meta.timezone} onChange={onTimezoneChange} />
        </>
      ) : (
        <>
          <h2 className="mb-6 text-center text-lg font-medium text-slate-400">Choisissez un jour</h2>
          <SchedulingCalendarPreview />
          <TimezoneRow timezone={meta.timezone} onChange={onTimezoneChange} />
        </>
      )}
    </div>
  )
}
