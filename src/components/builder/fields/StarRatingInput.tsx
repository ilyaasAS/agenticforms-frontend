import { Star } from 'lucide-react'
import { starFillAmount } from './ratingField'

type StarRatingInputProps = {
  value: number | null
  maxStars: number
  starColor: string
  allowHalf?: boolean
  editable?: boolean
  size?: number
  emptyOpacity?: number
  className?: string
  onChange?: (value: number) => void
  'aria-label'?: string
}

export function StarRatingInput({
  value,
  maxStars,
  starColor,
  allowHalf = false,
  editable = true,
  size = 28,
  emptyOpacity = 0.28,
  className = '',
  onChange,
  'aria-label': ariaLabel = 'Évaluation par étoiles',
}: StarRatingInputProps) {
  function pickValue(index: number, clientX: number, target: HTMLElement) {
    if (!editable || !onChange) return
    const rect = target.getBoundingClientRect()
    const ratio = (clientX - rect.left) / Math.max(rect.width, 1)
    if (allowHalf) {
      const half = ratio < 0.5 ? index + 0.5 : index + 1
      onChange(half)
      return
    }
    onChange(index + 1)
  }

  return (
    <div
      className={`inline-flex items-center gap-1 ${className}`}
      role={editable ? 'radiogroup' : 'img'}
      aria-label={ariaLabel}
    >
      {Array.from({ length: maxStars }, (_, index) => {
        const fill = starFillAmount(value, index)
        const selected =
          value != null &&
          (allowHalf
            ? value >= index + 0.5
            : Math.round(value) >= index + 1)
        return (
          <button
            key={index}
            type="button"
            disabled={!editable}
            role={editable ? 'radio' : undefined}
            aria-checked={editable ? selected : undefined}
            aria-label={`${index + 1} étoile${index + 1 > 1 ? 's' : ''}`}
            onClick={(event) =>
              pickValue(index, event.clientX, event.currentTarget)
            }
            className={`relative shrink-0 ${
              editable ? 'cursor-pointer' : 'cursor-default'
            } disabled:cursor-default`}
            style={{ width: size, height: size }}
          >
            <Star
              size={size}
              strokeWidth={1.5}
              className="absolute inset-0"
              style={{ color: starColor, opacity: emptyOpacity }}
              fill="currentColor"
              aria-hidden
            />
            <span
              className="absolute inset-0 overflow-hidden"
              style={{ width: `${fill * 100}%` }}
              aria-hidden
            >
              <Star
                size={size}
                strokeWidth={1.5}
                style={{ color: starColor }}
                fill="currentColor"
              />
            </span>
          </button>
        )
      })}
    </div>
  )
}
