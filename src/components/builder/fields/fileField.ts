import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_FILE_LABEL = 'Téléchargez un fichier'
export const DEFAULT_FILE_ERROR = 'Veuillez téléverser un fichier valide.'
export const DEFAULT_MAX_FILES = 5
export const DEFAULT_MAX_FILE_SIZE_MB = 20

export type FileUploadItem = {
  name: string
  url: string
  contentType?: string
  sizeBytes?: number
}

export type FileTypeOption = {
  id: string
  label: string
  /** Extensions sans point, ex. jpg */
  extensions: string[]
  mimeTypes: string[]
}

export const FILE_TYPE_OPTIONS: FileTypeOption[] = [
  { id: 'jpeg', label: 'JPEG', extensions: ['jpg', 'jpeg'], mimeTypes: ['image/jpeg', 'image/jpg'] },
  { id: 'png', label: 'PNG', extensions: ['png'], mimeTypes: ['image/png'] },
  { id: 'gif', label: 'GIF', extensions: ['gif'], mimeTypes: ['image/gif'] },
  { id: 'svg', label: 'SVG', extensions: ['svg'], mimeTypes: ['image/svg+xml'] },
  { id: 'webp', label: 'WebP', extensions: ['webp'], mimeTypes: ['image/webp'] },
  { id: 'bmp', label: 'BMP', extensions: ['bmp'], mimeTypes: ['image/bmp'] },
  { id: 'pdf', label: 'PDF', extensions: ['pdf'], mimeTypes: ['application/pdf'] },
  {
    id: 'docx',
    label: 'Document Word (DOCX)',
    extensions: ['docx'],
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
  },
  {
    id: 'doc',
    label: 'Document Word (DOC)',
    extensions: ['doc'],
    mimeTypes: ['application/msword'],
  },
]

export function resolveMinFiles(settings: FieldSettings | null | undefined): number | null {
  const value = settings?.minFiles
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value
  if (typeof value === 'string' && value.trim() && !value.includes('{{')) {
    const n = Number(value.trim())
    return Number.isFinite(n) && n > 0 ? n : null
  }
  return null
}

export function resolveMaxFiles(settings: FieldSettings | null | undefined): number {
  const value = settings?.maxFiles
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value
  if (typeof value === 'string' && value.trim() && !value.includes('{{')) {
    const n = Number(value.trim())
    if (Number.isFinite(n) && n > 0) return n
  }
  return DEFAULT_MAX_FILES
}

export function resolveMaxFileSizeMb(settings: FieldSettings | null | undefined): number {
  const value = settings?.maxFileSizeMb
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value
  return DEFAULT_MAX_FILE_SIZE_MB
}

export function resolveLimitFileSize(settings: FieldSettings | null | undefined): boolean {
  return settings?.limitFileSize === true
}

export function resolveShowUploadLimits(settings: FieldSettings | null | undefined): boolean {
  return settings?.showUploadLimits === true
}

export function resolveAcceptedFileTypes(
  settings: FieldSettings | null | undefined,
): string[] {
  return (settings?.acceptedFileTypes ?? []).filter(Boolean)
}

export function resolveFileErrorMessage(
  settings: FieldSettings | null | undefined,
): string {
  return settings?.errorMessage?.trim() || DEFAULT_FILE_ERROR
}

export function parseFileUploadValue(raw: string | null | undefined): FileUploadItem[] {
  if (!raw?.trim()) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (Array.isArray(parsed)) {
      return parsed
        .map((item) => normalizeFileItem(item))
        .filter((item): item is FileUploadItem => item != null)
    }
    const single = normalizeFileItem(parsed)
    return single ? [single] : []
  } catch {
    // Liste d’URLs (une par ligne) — valeur par défaut intégration tierce.
    return raw
      .split(/[\n,]+/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map((url) => {
        const name = url.split('/').pop()?.split('?')[0] || 'fichier'
        return { name: decodeURIComponent(name), url }
      })
  }
}

function normalizeFileItem(raw: unknown): FileUploadItem | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const obj = raw as Record<string, unknown>
  const url = typeof obj.url === 'string' ? obj.url.trim() : ''
  if (!url) return null
  const name =
    typeof obj.name === 'string' && obj.name.trim()
      ? obj.name.trim()
      : url.split('/').pop()?.split('?')[0] || 'fichier'
  return {
    name,
    url,
    contentType: typeof obj.contentType === 'string' ? obj.contentType : undefined,
    sizeBytes: typeof obj.sizeBytes === 'number' ? obj.sizeBytes : undefined,
  }
}

export function serializeFileUploadValue(items: FileUploadItem[]): string {
  if (items.length === 0) return ''
  return JSON.stringify(items)
}

const IMAGE_EXT_RE = /\.(jpe?g|png|gif|webp|bmp|svg|avif)(\?|#|$)/i

/** URL directe d’image (extension, data:, ou fichier média stocké). */
export function looksLikeDirectImageUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('data:image')) return true
  if (trimmed.startsWith('blob:')) return true
  const lower = trimmed.toLowerCase()
  if (IMAGE_EXT_RE.test(lower)) return true
  // /v1/media/files/<uuid>.png
  if (lower.includes('/v1/media/files/') || lower.includes('/api/v1/media/files/')) {
    return IMAGE_EXT_RE.test(lower) || !/\.(pdf|docx?|xlsx?|zip)(\?|#|$)/i.test(lower)
  }
  return false
}

export function isImageFileItem(item: FileUploadItem): boolean {
  const type = (item.contentType ?? '').toLowerCase()
  if (type.startsWith('image/')) return true
  const lower = item.name.toLowerCase()
  if (IMAGE_EXT_RE.test(lower)) return true
  return looksLikeDirectImageUrl(item.url)
}

/** true si l’URL ressemble à une page web (pas un fichier image direct). */
export function looksLikeWebPageUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return false
  if (looksLikeDirectImageUrl(trimmed)) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function buildAcceptAttribute(settings: FieldSettings | null | undefined): string | undefined {
  const ids = resolveAcceptedFileTypes(settings)
  if (ids.length === 0) return undefined
  const parts: string[] = []
  for (const id of ids) {
    const option = FILE_TYPE_OPTIONS.find((item) => item.id === id)
    if (!option) continue
    for (const ext of option.extensions) parts.push(`.${ext}`)
    for (const mime of option.mimeTypes) parts.push(mime)
  }
  return parts.length > 0 ? parts.join(',') : undefined
}

export function fileMatchesAccepted(
  file: File,
  settings: FieldSettings | null | undefined,
): boolean {
  const ids = resolveAcceptedFileTypes(settings)
  if (ids.length === 0) return true
  const name = file.name.toLowerCase()
  const mime = (file.type || '').toLowerCase()
  for (const id of ids) {
    const option = FILE_TYPE_OPTIONS.find((item) => item.id === id)
    if (!option) continue
    if (option.mimeTypes.some((t) => t === mime)) return true
    if (option.extensions.some((ext) => name.endsWith(`.${ext}`))) return true
  }
  return false
}

export function formatFileSizeLimitLabel(mb: number): string {
  if (mb >= 1024) {
    const gb = mb / 1024
    return Number.isInteger(gb) ? `${gb} Go` : `${gb.toFixed(1)} Go`
  }
  return `${mb} Mo`
}

export function uploadLimitsHint(settings: FieldSettings | null | undefined): string | null {
  if (!resolveShowUploadLimits(settings)) return null
  const parts: string[] = []
  if (resolveLimitFileSize(settings)) {
    parts.push(`Max ${formatFileSizeLimitLabel(resolveMaxFileSizeMb(settings))}`)
  }
  const types = resolveAcceptedFileTypes(settings)
  if (types.length > 0) {
    const labels = types
      .map((id) => FILE_TYPE_OPTIONS.find((item) => item.id === id)?.label ?? id)
      .join(', ')
    parts.push(labels)
  }
  return parts.length > 0 ? parts.join(' · ') : null
}
