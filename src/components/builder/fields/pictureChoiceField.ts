import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_PICTURE_CHOICE_LABEL = 'Choisissez une image'
export const DEFAULT_PICTURE_CHOICE_OPTIONS = ['Option 1', 'Option 2']
export const DEFAULT_IMAGE_HEIGHT = 130
export const DEFAULT_OPTION_BG = '#ffffff'

export type PictureLayout = 'normal' | 'compact'

const PLACEHOLDER_GRADIENTS = [
  'linear-gradient(135deg, #fb7185 0%, #fbbf24 35%, #34d399 70%, #60a5fa 100%)',
  'linear-gradient(135deg, #a78bfa 0%, #f472b6 40%, #fb923c 100%)',
  'linear-gradient(135deg, #38bdf8 0%, #4ade80 50%, #facc15 100%)',
  'linear-gradient(135deg, #f97316 0%, #ec4899 50%, #8b5cf6 100%)',
]

export function allowMultiplePictures(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.allowMultiple === true
}

export function resolveImageHeight(
  settings: FieldSettings | null | undefined,
): number {
  const raw = settings?.imageHeight
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return Math.round(raw)
  return DEFAULT_IMAGE_HEIGHT
}

export function resolveOptionBgColor(
  settings: FieldSettings | null | undefined,
): string {
  const color = settings?.optionBgColor?.trim()
  return color || DEFAULT_OPTION_BG
}

export function resolvePictureLayout(
  settings: FieldSettings | null | undefined,
): PictureLayout {
  return settings?.pictureLayout === 'compact' ? 'compact' : 'normal'
}

export function resolveOptionImages(
  options: string[],
  settings: FieldSettings | null | undefined,
): Array<string | null> {
  const images = settings?.optionImages ?? []
  return options.map((_, index) => {
    const url = images[index]?.trim()
    return url ? url : null
  })
}

export function syncOptionImages(
  options: string[],
  previousOptions: string[],
  previousImages: Array<string | null | undefined> | null | undefined,
): Array<string | null> {
  const prev = previousImages ?? []
  return options.map((option, index) => {
    const oldIndex = previousOptions.indexOf(option)
    if (oldIndex >= 0) {
      const url = prev[oldIndex]?.trim()
      return url ? url : null
    }
    const url = prev[index]?.trim()
    return url ? url : null
  })
}

export function placeholderGradient(index: number): string {
  return PLACEHOLDER_GRADIENTS[index % PLACEHOLDER_GRADIENTS.length]!
}
