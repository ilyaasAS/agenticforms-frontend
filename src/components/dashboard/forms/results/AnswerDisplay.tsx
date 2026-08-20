import {
  formatSchedulingBookingDisplay,
  isSchedulingSlotField,
  parseSchedulingBookingAnswer,
} from '../../../builder/scheduling/schedulingMeta'
import type { FormResultsField } from '../../../../forms/types'
import { absoluteMediaUrl } from '../../../../api/mediaApi'
import {
  formatLocationDisplay,
  parseLocationValue,
} from '../../../builder/fields/locationField'
import {
  formatVoiceDuration,
  parseVoiceValue,
} from '../../../builder/fields/voiceField'
import { VoiceAudioPlayer } from '../../../builder/fields/VoiceAudioPlayer'
import { parseAddressValue } from '../../../builder/fields/addressField'
import {
  isImageFileItem,
  parseFileUploadValue,
} from '../../../builder/fields/fileField'
import { parseSignatureValue } from '../../../builder/fields/signatureField'
import { parseRankingValue } from '../../../builder/fields/rankingField'
import {
  formatSliderDisplay,
  parseSliderValue,
  resolveSliderMax,
  resolveSliderMin,
  showSliderAsPercentage,
} from '../../../builder/fields/sliderField'
import {
  parseOpinionValue,
  resolveOpinionScaleValues,
  resolveScaleEnd,
  resolveScaleStart,
} from '../../../builder/fields/opinionScaleField'
import { parsePickerSelection } from '../../../builder/fields/submissionPickerField'
import { parseSubformEntries } from '../../../builder/fields/subformField'
import {
  isTableRowEmpty,
  parseTableRows,
  resolveTableColumns,
} from '../../../builder/fields/tableField'

/** Affichage riche d’une réponse (vocal, fichier, signature…) dans Résultats. */
export function AnswerDisplay({
  field,
  value,
}: {
  field: FormResultsField
  value: string | null | undefined
}) {
  const raw = value?.trim() ?? ''
  if (!raw) {
    return <span className="text-slate-400">—</span>
  }

  const schedulingDisplay =
    isSchedulingSlotField(field) || raw.startsWith('{')
      ? formatSchedulingBookingDisplay(raw)
      : null
  if (schedulingDisplay) {
    const booking = parseSchedulingBookingAnswer(raw)
    if (booking?.htmlLink) {
      return (
        <a
          href={booking.htmlLink}
          target="_blank"
          rel="noreferrer"
          className="whitespace-nowrap text-sm font-medium text-[#2563eb] hover:underline"
          title={schedulingDisplay}
        >
          {schedulingDisplay}
        </a>
      )
    }
    return (
      <span className="whitespace-nowrap text-sm text-slate-800" title={schedulingDisplay}>
        {schedulingDisplay}
      </span>
    )
  }

  const fieldType = String(field.fieldType ?? '')
  const voiceGuess = parseVoiceValue(raw)
  const signatureGuess = parseSignatureValue(raw)
  const fileGuess = parseFileUploadValue(raw)
  const looksLikeFileJson =
    fileGuess.length > 0 &&
    (raw.startsWith('[') || raw.startsWith('{')) &&
    (raw.includes('"url"') || raw.includes('"name"'))

  if (fieldType === 'VOICE' || voiceGuess) {
    const voice = voiceGuess
    if (!voice) {
      // Anciennes réponses tronquées (colonne TEXT ~64 Ko) : JSON audio incomplet.
      if (raw.includes('data:audio') || raw.includes('"mimeType"')) {
        return (
          <span className="text-sm text-amber-700">
            Enregistrement incomplet — réenregistrez et renvoyez le formulaire.
          </span>
        )
      }
      return <span className="text-slate-500">Enregistrement invalide</span>
    }
    return (
      <div className="min-w-[220px] max-w-sm space-y-2">
        <VoiceAudioPlayer
          src={voice.dataUrl}
          className="w-full"
        />
        <p className="text-xs text-slate-500">
          Durée : {formatVoiceDuration(voice.durationMs)}
        </p>
        {voice.transcript?.trim() ? (
          <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Transcription
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">
              {voice.transcript.trim()}
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-400">Aucune transcription</p>
        )}
      </div>
    )
  }

  if (fieldType === 'SIGNATURE' || signatureGuess) {
    const signature = signatureGuess
    if (!signature?.dataUrl) {
      if (raw.includes('data:image') || raw.includes('"dataUrl"')) {
        return (
          <span className="text-sm text-amber-700">
            Signature incomplète ou tronquée.
          </span>
        )
      }
      return <span className="text-slate-500">Signature invalide</span>
    }
    return (
      <a
        href={signature.dataUrl}
        target="_blank"
        rel="noreferrer"
        className="block min-w-[120px] max-w-[200px] overflow-hidden rounded-lg border border-slate-200 bg-white"
        title="Ouvrir la signature"
      >
        <img
          src={signature.dataUrl}
          alt="Signature"
          className="max-h-28 w-full object-contain p-1.5"
        />
      </a>
    )
  }

  if (fieldType === 'FILE' || looksLikeFileJson) {
    if (fileGuess.length === 0) {
      return <span className="text-slate-500">Fichier invalide</span>
    }
    return (
      <div className="flex min-w-[160px] max-w-xs flex-col gap-2">
        {fileGuess.map((item, index) => {
          const href = absoluteMediaUrl(item.url)
          const showImage = isImageFileItem(item)
          return (
            <a
              key={`${item.url}-${index}`}
              href={href}
              target="_blank"
              rel="noreferrer"
              className="overflow-hidden rounded-lg border border-slate-200 bg-white hover:border-slate-300"
              title={item.name}
            >
              {showImage ? (
                <img
                  src={href}
                  alt={item.name}
                  className="max-h-28 w-full object-contain p-1.5"
                />
              ) : null}
              <p className="truncate border-t border-slate-100 px-2 py-1.5 text-xs font-medium text-slate-700">
                {item.name || 'Fichier'}
              </p>
            </a>
          )
        })}
      </div>
    )
  }

  if (fieldType === 'RANKING') {
    const ranked = parseRankingValue(raw)
    if (ranked.length === 0) {
      return <span className="truncate text-slate-800" title={raw}>{raw}</span>
    }
    return (
      <ol className="list-decimal space-y-0.5 pl-4 text-sm text-slate-800">
        {ranked.map((item, index) => (
          <li key={`${item}-${index}`}>{item}</li>
        ))}
      </ol>
    )
  }

  if (fieldType === 'SLIDER') {
    const settings = field.settings ?? null
    const n = parseSliderValue(raw)
    if (n == null) {
      return <span className="truncate text-slate-800" title={raw}>{raw}</span>
    }
    const min = resolveSliderMin(settings)
    const max = resolveSliderMax(settings)
    const pct = max > min ? Math.min(100, Math.max(0, ((n - min) / (max - min)) * 100)) : 0
    const label =
      formatSliderDisplay(n, {
        ...(settings ?? {}),
        showCurrentValue: settings?.showCurrentValue !== false,
        showAsPercentage: showSliderAsPercentage(settings),
      }) || `${n} / ${max}`

    return (
      <div className="min-w-[140px] max-w-[220px] space-y-1.5">
        <p className="text-sm font-semibold tabular-nums text-slate-900">{label}</p>
        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-[#2563eb]"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-[11px] text-slate-500">
          Curseur · {min} → {max}
        </p>
      </div>
    )
  }

  if (fieldType === 'OPINION_SCALE' || fieldType === 'RATING') {
    const settings = field.settings ?? null
    const n =
      fieldType === 'OPINION_SCALE' ? parseOpinionValue(raw) : Number(raw)
    if (n == null || !Number.isFinite(n)) {
      return <span className="truncate text-slate-800" title={raw}>{raw}</span>
    }
    if (fieldType === 'OPINION_SCALE') {
      const start = resolveScaleStart(settings)
      const end = resolveScaleEnd(settings)
      const values = resolveOpinionScaleValues(settings)
      const ok = values.includes(n)
      return (
        <div className="min-w-[120px] space-y-1">
          <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1 text-sm font-semibold tabular-nums text-slate-900">
            {n}
          </span>
          <p className="text-[11px] text-slate-500">
            Échelle {start}–{end}
            {!ok ? ' · hors plage' : ''}
          </p>
        </div>
      )
    }
    return (
      <span className="inline-flex rounded-lg bg-amber-50 px-2.5 py-1 text-sm font-semibold tabular-nums text-amber-900">
        {n} ★
      </span>
    )
  }

  if (fieldType === 'SUBMISSION_PICKER') {
    const items = parsePickerSelection(raw)
    if (items.length === 0) {
      return <span className="truncate text-slate-800" title={raw}>{raw}</span>
    }
    return (
      <div className="min-w-[160px] max-w-[280px] space-y-1.5">
        {items.map((item) => (
          <div
            key={item.submissionId}
            className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-sm text-slate-900"
          >
            <p className="line-clamp-3 whitespace-pre-wrap break-words font-medium">
              {item.label || `Soumission #${item.submissionId}`}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Formulaire #{item.formId} · #{item.submissionId}
            </p>
          </div>
        ))}
      </div>
    )
  }

  if (fieldType === 'SUBFORM') {
    const entries = parseSubformEntries(raw)
    if (entries.length === 0) {
      return <span className="truncate text-slate-800" title={raw}>{raw}</span>
    }
    return (
      <div className="min-w-[160px] max-w-[280px] space-y-1.5">
        {entries.map((entry) => (
          <div
            key={entry.id}
            className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-sm text-slate-900"
          >
            <div className="mb-1 flex items-center gap-2">
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                  entry.status === 'completed'
                    ? 'bg-sky-100 text-sky-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {entry.status === 'completed' ? 'Complété' : 'En cours'}
              </span>
            </div>
            <p className="line-clamp-3 whitespace-pre-wrap break-words font-medium">
              {entry.label}
            </p>
          </div>
        ))}
      </div>
    )
  }

  if (fieldType === 'TABLE') {
    const columns = resolveTableColumns(field.settings)
    const rows = parseTableRows(raw).filter(
      (row) => columns.length === 0 || !isTableRowEmpty(row, columns),
    )
    if (rows.length === 0) {
      return <span className="truncate text-slate-800" title={raw}>{raw}</span>
    }
    return (
      <div className="min-w-[180px] max-w-[320px] space-y-1.5">
        {rows.map((row, index) => {
          const cells =
            columns.length > 0
              ? columns
                  .map((column) => {
                    const cell = row.values[column.id]?.trim() ?? ''
                    return cell ? `${column.label}: ${cell}` : null
                  })
                  .filter(Boolean)
              : Object.entries(row.values)
                  .map(([key, cell]) =>
                    cell?.trim() ? `${key}: ${cell.trim()}` : null,
                  )
                  .filter(Boolean)
          return (
            <div
              key={row.id}
              className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-sm text-slate-900"
            >
              <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Ligne {index + 1}
              </p>
              <p className="line-clamp-4 whitespace-pre-wrap break-words">
                {cells.length > 0 ? cells.join('\n') : '—'}
              </p>
            </div>
          )
        })}
      </div>
    )
  }

  if (fieldType === 'LOCATION') {
    const location = parseLocationValue(raw)
    if (!location) {
      return <span className="truncate text-slate-800" title={raw}>{raw}</span>
    }
    return (
      <span className="whitespace-pre-line text-sm text-slate-800">
        {formatLocationDisplay(location)}
      </span>
    )
  }

  if (fieldType === 'ADDRESS') {
    const address = parseAddressValue(raw)
    const lines = [
      address.address,
      address.address2,
      [address.city, address.state, address.zip].filter(Boolean).join(', '),
      address.country,
    ].filter((line) => line?.trim())
    if (lines.length === 0) {
      return <span className="text-slate-400">—</span>
    }
    return (
      <span className="whitespace-pre-line text-sm text-slate-800">
        {lines.join('\n')}
      </span>
    )
  }

  if (fieldType === 'CAPTCHA') {
    return <span className="text-sm text-slate-800">Vérifié</span>
  }

  // Évite d’afficher un data URL / JSON brut géant en texte.
  if (raw.startsWith('data:image')) {
    return (
      <a
        href={raw}
        target="_blank"
        rel="noreferrer"
        className="block min-w-[120px] max-w-[200px] overflow-hidden rounded-lg border border-slate-200 bg-white"
      >
        <img src={raw} alt="Image" className="max-h-28 w-full object-contain p-1.5" />
      </a>
    )
  }

  return (
    <span className="truncate text-slate-800" title={raw}>
      {raw.length > 120 ? `${raw.slice(0, 117)}…` : raw}
    </span>
  )
}
