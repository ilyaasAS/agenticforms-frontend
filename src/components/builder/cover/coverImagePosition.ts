import type { CSSProperties } from 'react'
import type { CoverImagePosition } from '../../dashboard/forms/formData'
import {
  COVER_IMAGE_SCALE_MAX,
  COVER_IMAGE_SCALE_MIN,
  DEFAULT_COVER_IMAGE_POSITION,
  DEFAULT_COVER_IMAGE_SCALE,
} from '../../dashboard/forms/formData'

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

/** Escape pour `url("...")` CSS (data URLs avec virgules, quotes, etc.). */
export function cssUrlValue(url: string): string {
  const escaped = url.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '')
  return `url("${escaped}")`
}

/** Normalise x/y/scale (valeurs legacy sans scale → zoom par défaut). */
export function normalizeCoverImagePosition(
  position?: Partial<CoverImagePosition> | null,
): CoverImagePosition {
  return {
    x: clamp(
      Number.isFinite(position?.x) ? Number(position?.x) : DEFAULT_COVER_IMAGE_POSITION.x,
      0,
      100,
    ),
    y: clamp(
      Number.isFinite(position?.y) ? Number(position?.y) : DEFAULT_COVER_IMAGE_POSITION.y,
      0,
      100,
    ),
    scale: clamp(
      Number.isFinite(position?.scale) ? Number(position?.scale) : DEFAULT_COVER_IMAGE_SCALE,
      COVER_IMAGE_SCALE_MIN,
      COVER_IMAGE_SCALE_MAX,
    ),
  }
}

/** Style pour `<img object-cover>` : position + zoom. */
export function coverMediaObjectStyle(
  position?: Partial<CoverImagePosition> | null,
): CSSProperties {
  const point = normalizeCoverImagePosition(position)
  return {
    objectPosition: `${point.x}% ${point.y}%`,
    transform: `scale(${point.scale})`,
    transformOrigin: `${point.x}% ${point.y}%`,
  }
}

/** Style pour calque `background-image` (page publique). */
export function coverMediaBackgroundStyle(
  url: string,
  position?: Partial<CoverImagePosition> | null,
): CSSProperties {
  const point = normalizeCoverImagePosition(position)
  return {
    backgroundImage: cssUrlValue(url),
    backgroundRepeat: 'no-repeat',
    backgroundSize: 'cover',
    backgroundPosition: `${point.x}% ${point.y}%`,
    transform: `scale(${point.scale})`,
    transformOrigin: `${point.x}% ${point.y}%`,
  }
}
