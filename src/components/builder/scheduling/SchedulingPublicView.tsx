import { NativeSchedulingEditorView, type NativeBookingField } from './NativeSchedulingEditorView'
import { CalendlyEmbed } from './CalendlyEmbed'
import { formatCalendlyBookingValue } from './calendlyUrl'
import { SchedulingCalendarPreview } from './SchedulingCalendarPreview'
import type { SchedulingMeta } from './schedulingMeta'

type ThemeColors = {
  textColor: string
  mutedColor: string
  inputBorder: string
}

type SchedulingPublicViewProps = {
  meta: SchedulingMeta
  booked: boolean
  theme: ThemeColors
  prefills?: { name?: string; email?: string }
  onBooked: (value: string, eventId?: string) => void
  onFieldAnswers?: (answers: Record<number, string>) => void
  bookingFields?: NativeBookingField[]
  formId?: number
  organizerLabel?: string
  previousEventId?: string
  onModify?: () => void
}

export function SchedulingPublicView({
  meta,
  booked,
  theme,
  prefills,
  onBooked,
  onFieldAnswers,
  bookingFields = [],
  formId,
  organizerLabel,
  previousEventId,
  onModify,
}: SchedulingPublicViewProps) {
  if (meta.provider === 'native') {
    if (booked) {
      return (
        <div className="mx-auto w-full max-w-[920px] rounded-2xl bg-white px-8 py-8 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
              <svg className="h-6 w-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-lg font-semibold text-slate-900">Créneau confirmé</p>
            <p className="mt-1 text-sm text-slate-500">Vous pouvez continuer le formulaire.</p>
            {onModify && (
              <button
                type="button"
                onClick={onModify}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                Modifier le créneau
              </button>
            )}
          </div>
        </div>
      )
    }
    return (
      <NativeSchedulingEditorView
        meta={meta}
        organizerLabel={organizerLabel || meta.organizer}
        viewMode="event"
        prefills={prefills}
        formId={formId}
        bookingFields={bookingFields}
        onFieldAnswers={onFieldAnswers}
        onBooked={onBooked}
        previousEventId={previousEventId}
      />
    )
  }

  const connected = meta.provider === 'calendly' && Boolean(meta.url)

  return (
    <div className="mx-auto w-full max-w-[440px] rounded-2xl bg-white px-8 py-8 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
      {booked ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4">
          <p className="text-sm font-semibold text-emerald-900">Créneau confirmé</p>
          <p className="mt-1 text-sm text-emerald-800">Vous pouvez continuer le formulaire.</p>
        </div>
      ) : connected ? (
        <CalendlyEmbed
          url={meta.url}
          interactive
          minHeight={680}
          prefills={prefills}
          onScheduled={() => onBooked(formatCalendlyBookingValue())}
        />
      ) : (
        <div>
          <h2 className="mb-6 text-center text-lg font-medium text-slate-400">Choisissez un jour</h2>
          <div
            className="mb-4 rounded-xl border px-4 py-3 text-sm"
            style={{ borderColor: theme.inputBorder, color: theme.mutedColor }}
          >
            Calendrier non connecté. L’organisateur n’a pas encore lié son événement Calendly.
          </div>
          <div className="pointer-events-none opacity-60">
            <SchedulingCalendarPreview />
          </div>
        </div>
      )}
    </div>
  )
}
