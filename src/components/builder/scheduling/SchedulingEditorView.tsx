import { useState, type DragEvent } from 'react'
import { Globe, Settings } from 'lucide-react'
import {
  CATALOG_MIME,
  ELEMENT_CATALOG,
  type CatalogElement,
} from '../elements/elementCatalog'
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
  onNativeOpenFieldSettings?: (fieldId: number) => void
  onNativeDuplicateField?: (fieldId: number) => void
  onNativeDeleteField?: (fieldId: number) => void
  onNativeChangeFieldCatalog?: (fieldId: number, element: CatalogElement) => void
  onNativeUpdateFieldLabel?: (fieldId: number, label: string) => void
  onNativeEnterBooking?: () => void
  onNativeEnterEvent?: () => void
  /** Drop catalogue sur la carte Calendly (les champs s’affichent via FormFieldsEditor). */
  onCalendlyInsertCatalog?: (element: CatalogElement) => void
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

function isCatalogDrag(event: DragEvent) {
  const types = Array.from(event.dataTransfer.types as ArrayLike<string>)
  return types.includes(CATALOG_MIME) || types.includes('text/plain')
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
  onNativeOpenFieldSettings,
  onNativeDuplicateField,
  onNativeDeleteField,
  onNativeChangeFieldCatalog,
  onNativeUpdateFieldLabel,
  onNativeEnterBooking,
  onNativeEnterEvent,
  onCalendlyInsertCatalog,
}: SchedulingEditorViewProps) {
  const [dropActive, setDropActive] = useState(false)

  if (meta.provider === 'native') {
    return (
      <NativeSchedulingEditorView
        meta={meta}
        organizerLabel={organizerLabel}
        viewMode={nativeViewMode}
        bookingFields={nativeBookingFields}
        selectedFieldId={nativeSelectedFieldId}
        onSelectField={onNativeSelectField}
        onOpenFieldSettings={onNativeOpenFieldSettings}
        onDuplicateField={onNativeDuplicateField}
        onDeleteField={onNativeDeleteField}
        onChangeFieldCatalog={onNativeChangeFieldCatalog}
        onUpdateFieldLabel={onNativeUpdateFieldLabel}
        onEnterBooking={onNativeEnterBooking}
        onEnterEvent={onNativeEnterEvent}
      />
    )
  }

  function handleDragOver(event: DragEvent) {
    if (!onCalendlyInsertCatalog || !isCatalogDrag(event)) return
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = 'copy'
    setDropActive(true)
  }

  function handleDragLeave(event: DragEvent) {
    if (event.currentTarget.contains(event.relatedTarget as Node)) return
    setDropActive(false)
  }

  function handleDrop(event: DragEvent) {
    if (!onCalendlyInsertCatalog) return
    event.preventDefault()
    event.stopPropagation()
    setDropActive(false)
    const raw =
      event.dataTransfer.getData(CATALOG_MIME) ||
      event.dataTransfer.getData('text/plain')
    if (!raw) return
    const element =
      ELEMENT_CATALOG.find((item) => item.id === raw) ??
      ELEMENT_CATALOG.find((item) => item.label === raw)
    if (element && !element.stub && !element.pageFeature) {
      onCalendlyInsertCatalog(element)
    }
  }

  return (
    <div
      className={`relative w-full max-w-[440px] rounded-2xl bg-white px-8 py-8 shadow-[0_8px_30px_rgba(0,0,0,0.12)] transition ${
        dropActive ? 'ring-2 ring-[#2563eb] ring-offset-2' : ''
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <button
        type="button"
        onClick={onOpenSettings}
        aria-label="Paramètres Calendly"
        className="absolute -right-3 top-6 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm hover:bg-slate-50"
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
          <h2 className="mb-6 text-center text-lg font-medium text-slate-400">
            Choisissez un jour
          </h2>
          <SchedulingCalendarPreview />
          <TimezoneRow timezone={meta.timezone} onChange={onTimezoneChange} />
        </>
      )}

      {dropActive ? (
        <p className="mt-4 text-center text-xs font-medium text-[#2563eb]">
          Déposer pour ajouter un champ sous Calendly
        </p>
      ) : null}
    </div>
  )
}
