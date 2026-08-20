import type { FieldSettings } from '../../../forms/types'
import {
  parseOpinionValue,
  resolveOpinionScaleValues,
  resolveScaleLeftLabel,
  resolveScaleRightLabel,
  serializeOpinionValue,
} from './opinionScaleField'

type OpinionScaleInputProps = {
  value: string
  settings: FieldSettings | null | undefined
  onChange: (value: string) => void
  textColor: string
  mutedColor: string
  borderColor: string
  buttonBg: string
  buttonText: string
  inputBg: string
  editable?: boolean
  className?: string
  'aria-label'?: string
}

export function OpinionScaleInput({
  value,
  settings,
  onChange,
  textColor,
  mutedColor,
  borderColor,
  buttonBg,
  buttonText,
  inputBg,
  editable = true,
  className = '',
  'aria-label': ariaLabel = "Échelle d'opinion",
}: OpinionScaleInputProps) {
  const values = resolveOpinionScaleValues(settings)
  const selected = parseOpinionValue(value)
  const leftLabel = resolveScaleLeftLabel(settings)
  const rightLabel = resolveScaleRightLabel(settings)

  return (
    <div className={`w-full text-left ${className}`}>
      <div
        className="flex flex-wrap gap-2"
        role={editable ? 'radiogroup' : 'group'}
        aria-label={ariaLabel}
      >
        {values.map((score) => {
          const isSelected = selected === score
          return (
            <button
              key={score}
              type="button"
              disabled={!editable}
              role={editable ? 'radio' : undefined}
              aria-checked={editable ? isSelected : undefined}
              aria-label={`Note ${score}`}
              onClick={() => {
                if (!editable) return
                onChange(serializeOpinionValue(score))
              }}
              className="flex h-10 min-w-10 items-center justify-center rounded-xl border px-2.5 text-sm font-semibold transition disabled:cursor-default"
              style={{
                borderColor: isSelected ? buttonBg : borderColor,
                backgroundColor: isSelected ? buttonBg : inputBg,
                color: isSelected ? buttonText : textColor,
              }}
            >
              {score}
            </button>
          )
        })}
      </div>

      {leftLabel || rightLabel ? (
        <div
          className="mt-2 flex justify-between gap-3 text-xs"
          style={{ color: mutedColor }}
        >
          <span className="max-w-[45%]">{leftLabel || '\u00a0'}</span>
          <span className="max-w-[45%] text-right">{rightLabel || '\u00a0'}</span>
        </div>
      ) : null}
    </div>
  )
}
