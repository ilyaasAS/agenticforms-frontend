import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_SIGNATURE_LABEL = 'Signature'
export const DEFAULT_SIGNATURE_BUTTON = 'Ajouter une signature'
export const DEFAULT_SIGNATURE_HEADER =
  'Veuillez apposer votre signature ci-dessous.'
export const DEFAULT_SIGNATURE_ERROR = 'Veuillez fournir une signature.'
export const DEFAULT_SIGNATURE_TYPE_PLACEHOLDER = 'tapez votre signature ici…'

export type SignatureMode = 'draw' | 'type' | 'upload'

export type SignatureValue = {
  mode: SignatureMode
  dataUrl: string
  text?: string
  fontFamily?: string
}

export type SignatureFontOption = {
  id: string
  label: string
  family: string
}

/** Polices cursives (aperçu « Taper ») — fallback système. */
export const SIGNATURE_FONT_OPTIONS: SignatureFontOption[] = [
  {
    id: 'script',
    label: 'Votre signature',
    family: '"Segoe Script", "Snell Roundhand", "Brush Script MT", cursive',
  },
  {
    id: 'hand',
    label: 'Votre signature',
    family: '"Apple Chancery", "Bradley Hand", "Comic Sans MS", cursive',
  },
  {
    id: 'elegant',
    label: 'Votre signature',
    family: 'Georgia, "Times New Roman", serif',
  },
  {
    id: 'mono',
    label: 'Votre signature',
    family: '"Courier New", Courier, monospace',
  },
  {
    id: 'sans',
    label: 'Votre signature',
    family: 'system-ui, -apple-system, sans-serif',
  },
]

export function resolveSignatureHeader(
  settings: FieldSettings | null | undefined,
): string {
  const custom = settings?.signatureHeader?.trim()
  return custom || DEFAULT_SIGNATURE_HEADER
}

export function resolveShowSignatureUpload(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.showSignatureUpload !== false
}

export function resolveShowSignatureType(
  settings: FieldSettings | null | undefined,
): boolean {
  return settings?.showSignatureType !== false
}

export function resolveSignatureErrorMessage(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.errorMessage?.trim() || DEFAULT_SIGNATURE_ERROR
}

export function parseSignatureValue(
  raw: string | null | undefined,
): SignatureValue | null {
  if (!raw?.trim()) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      typeof (parsed as SignatureValue).dataUrl === 'string' &&
      (parsed as SignatureValue).dataUrl.startsWith('data:image')
    ) {
      const value = parsed as SignatureValue
      const mode: SignatureMode =
        value.mode === 'type' || value.mode === 'upload' || value.mode === 'draw'
          ? value.mode
          : 'draw'
      return {
        mode,
        dataUrl: value.dataUrl,
        text: typeof value.text === 'string' ? value.text : undefined,
        fontFamily:
          typeof value.fontFamily === 'string' ? value.fontFamily : undefined,
      }
    }
  } catch {
    // data URL brute
    if (raw.startsWith('data:image')) {
      return { mode: 'draw', dataUrl: raw }
    }
  }
  return null
}

export function serializeSignatureValue(value: SignatureValue): string {
  return JSON.stringify(value)
}

/** Rend un texte en image PNG (data URL) pour le mode Taper. */
export function renderTypedSignatureDataUrl(
  text: string,
  fontFamily: string,
  width = 640,
  height = 220,
): string {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#111827'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let size = 48
  ctx.font = `${size}px ${fontFamily}`
  while (size > 18 && ctx.measureText(text).width > width - 48) {
    size -= 2
    ctx.font = `${size}px ${fontFamily}`
  }
  ctx.fillText(text.trim() || ' ', width / 2, height / 2)
  return canvas.toDataURL('image/png')
}
