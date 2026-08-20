import type { CSSProperties } from 'react'
import type { FieldSettings } from '../../../forms/types'
import {
  formatSliderDisplay,
  parseSliderValue,
  resolveSliderLeftLabel,
  resolveSliderMax,
  resolveSliderMin,
  resolveSliderRightLabel,
  resolveSliderStep,
  serializeSliderValue,
  showSliderAsPercentage,
  showSliderCurrentValue,
  snapSliderValue,
} from './sliderField'

type SliderInputProps = {
  value: string
  settings: FieldSettings | null | undefined
  onChange: (value: string) => void
  textColor: string
  mutedColor: string
  /** Fond du formulaire / canvas — sert au contraste de la piste. */
  canvasBg?: string
  fillColor?: string
  editable?: boolean
  showClear?: boolean
  className?: string
  'aria-label'?: string
}

function luminance(color: string | undefined): number {
  if (!color?.trim()) return 255
  const c = color.trim()
  if (c.startsWith('rgba') || c.startsWith('rgb')) {
    const nums = c.match(/[\d.]+/g)?.map(Number) ?? []
    const [r = 255, g = 255, b = 255] = nums
    return (r * 299 + g * 587 + b * 114) / 1000
  }
  let hex = c.replace('#', '')
  if (hex.length === 3) hex = hex.split('').map((ch) => ch + ch).join('')
  if (hex.length !== 6) return 255
  const r = Number.parseInt(hex.slice(0, 2), 16)
  const g = Number.parseInt(hex.slice(2, 4), 16)
  const b = Number.parseInt(hex.slice(4, 6), 16)
  if ([r, g, b].some((n) => Number.isNaN(n))) return 255
  return (r * 299 + g * 587 + b * 114) / 1000
}

export function SliderInput({
  value,
  settings,
  onChange,
  textColor,
  mutedColor,
  canvasBg,
  fillColor = '#2563eb',
  editable = true,
  showClear = true,
  className = '',
  'aria-label': ariaLabel = 'Curseur',
}: SliderInputProps) {
  const min = resolveSliderMin(settings)
  const max = resolveSliderMax(settings)
  const step = resolveSliderStep(settings)
  const parsed = parseSliderValue(value)
  const displayValue = parsed ?? min
  const hasValue = parsed != null
  const pct =
    max > min ? Math.min(100, Math.max(0, ((displayValue - min) / (max - min)) * 100)) : 0
  const label = formatSliderDisplay(hasValue ? parsed : null, settings)
  const leftLabel = resolveSliderLeftLabel(settings)
  const rightLabel = resolveSliderRightLabel(settings)
  const showValueChrome =
    hasValue &&
    (showSliderCurrentValue(settings) || showSliderAsPercentage(settings)) &&
    Boolean(label)

  // Fond clair → piste grise ; fond sombre → piste claire (style Fillout).
  const lightCanvas =
    canvasBg != null ? luminance(canvasBg) > 160 : luminance(textColor) < 140
  const resolvedTrack = lightCanvas ? '#cbd5e1' : 'rgba(255, 255, 255, 0.42)'
  const trackBorder = lightCanvas ? '#94a3b8' : 'rgba(255, 255, 255, 0.65)'
  const resolvedThumb = lightCanvas ? '#ffffff' : '#ffffff'
  const thumbRing = lightCanvas ? fillColor : 'rgba(255,255,255,0.95)'

  return (
    <div className={`w-full text-left ${className}`}>
      {showValueChrome ? (
        <div className="mb-2 flex justify-end">
          <span className="text-sm font-semibold tabular-nums" style={{ color: textColor }}>
            {label}
          </span>
        </div>
      ) : null}

      <div className="relative py-3">
        <div
          className="pointer-events-none absolute top-1/2 left-0 h-2.5 w-full -translate-y-1/2 rounded-full"
          style={{
            backgroundColor: resolvedTrack,
            boxShadow: `inset 0 0 0 1px ${trackBorder}`,
          }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute top-1/2 left-0 h-2.5 -translate-y-1/2 rounded-full"
          style={{
            width: `${pct}%`,
            backgroundColor: fillColor,
            opacity: hasValue ? 1 : 0.5,
          }}
          aria-hidden
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={displayValue}
          disabled={!editable}
          aria-label={ariaLabel}
          onChange={(event) => {
            const next = snapSliderValue(Number(event.target.value), settings)
            onChange(serializeSliderValue(next))
          }}
          className="slider-input relative z-10 h-2.5 w-full cursor-pointer appearance-none bg-transparent disabled:cursor-default"
          style={{ color: resolvedThumb } as CSSProperties}
        />
        <style>{`
          .slider-input::-webkit-slider-runnable-track {
            height: 10px;
            background: transparent;
            border: none;
          }
          .slider-input::-moz-range-track {
            height: 10px;
            background: transparent;
            border: none;
          }
          .slider-input::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 20px;
            height: 20px;
            margin-top: -5px;
            border-radius: 9999px;
            background: ${resolvedThumb};
            border: 2px solid ${thumbRing};
            box-shadow: 0 1px 5px rgba(15, 23, 42, 0.4), 0 0 0 3px ${
              lightCanvas ? 'rgba(37, 99, 235, 0.18)' : 'rgba(255, 255, 255, 0.22)'
            };
          }
          .slider-input::-moz-range-thumb {
            width: 20px;
            height: 20px;
            border-radius: 9999px;
            background: ${resolvedThumb};
            border: 2px solid ${thumbRing};
            box-shadow: 0 1px 5px rgba(15, 23, 42, 0.4), 0 0 0 3px ${
              lightCanvas ? 'rgba(37, 99, 235, 0.18)' : 'rgba(255, 255, 255, 0.22)'
            };
          }
        `}</style>
      </div>

      {leftLabel || rightLabel ? (
        <div className="mt-1 flex justify-between gap-2 text-xs" style={{ color: mutedColor }}>
          <span>{leftLabel || '\u00a0'}</span>
          <span>{rightLabel || '\u00a0'}</span>
        </div>
      ) : (
        <div
          className="mt-0.5 flex justify-between gap-2 text-[11px] tabular-nums"
          style={{ color: mutedColor }}
        >
          <span>{min}</span>
          <span>{max}</span>
        </div>
      )}

      {showClear && hasValue && editable ? (
        <button
          type="button"
          onClick={() => onChange('')}
          className="mt-2 text-sm font-medium underline-offset-2 hover:underline"
          style={{ color: mutedColor }}
        >
          Clair
        </button>
      ) : null}
    </div>
  )
}
