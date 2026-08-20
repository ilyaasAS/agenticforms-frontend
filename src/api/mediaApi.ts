import { apiRequest, uploadMultipart } from './client'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api'

export type ResolveImageApiResponse = {
  ok: boolean
  imageUrl: string | null
  source: string | null
  message: string | null
}

export type MediaUploadResponse = {
  url: string
  contentType: string
  sizeBytes: number
}

export function resolveImageFromPage(url: string): Promise<ResolveImageApiResponse> {
  const params = new URLSearchParams({ url })
  return apiRequest<ResolveImageApiResponse>(`/v1/media/resolve-image?${params.toString()}`)
}

/** URL same-origin du proxy image (cookies auth inclus automatiquement). */
export function mediaProxyUrl(remoteUrl: string): string {
  const params = new URLSearchParams({ url: remoteUrl })
  return `${API_BASE_URL}/v1/media/proxy?${params.toString()}`
}

export function isMediaProxyUrl(url: string): boolean {
  return url.includes('/v1/media/proxy?') || url.includes('/api/v1/media/proxy?')
}

export function isMediaFileUrl(url: string): boolean {
  return url.includes('/v1/media/files/') || url.includes('/api/v1/media/files/')
}

/** Normalise une URL média relative (`/v1/media/files/...`) vers l’API. */
export function absoluteMediaUrl(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return trimmed
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (trimmed.startsWith('/api/')) return trimmed
  if (trimmed.startsWith('/v1/')) return `${API_BASE_URL}${trimmed}`
  if (trimmed.startsWith('v1/')) return `${API_BASE_URL}/${trimmed}`
  return trimmed
}

const TRACKING_QUERY = /^(utm_|fbclid$|gclid$|mc_|_ga$|ref$|source$|campaign$)/i
const IMAGE_KEEP_QUERY = new Set(['w', 'h', 'q', 'fit', 'crop', 'auto', 'fm', 'ixid', 'ixlib', 'width', 'height'])

/**
 * Raccourcit une URL d’image pour la galerie / pages_json :
 * retire UTM & tracking, conserve les params utiles au CDN image.
 */
export function sanitizeStoredImageUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return trimmed
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed
  if (isMediaFileUrl(trimmed) || trimmed.startsWith('/v1/media/') || trimmed.startsWith('/api/v1/media/')) {
    return absoluteMediaUrl(trimmed)
  }
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return trimmed

    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING_QUERY.test(key)) {
        url.searchParams.delete(key)
      }
    }

    // Query trop longue → ne garder que les paramètres image utiles.
    if (url.search.length > 180) {
      const slim = new URL(url.origin + url.pathname)
      for (const key of IMAGE_KEEP_QUERY) {
        const value = url.searchParams.get(key)
        if (value) slim.searchParams.set(key, value)
      }
      return slim.toString()
    }

    return url.toString()
  } catch {
    return trimmed
  }
}

/** Upload authentifié → URL courte persistable dans pages_json. */
export async function uploadMediaFile(file: File): Promise<string> {
  const response = await uploadMultipart<MediaUploadResponse>('/v1/media/upload', file)
  if (!response?.url) {
    throw new Error('Réponse d’upload invalide')
  }
  return absoluteMediaUrl(response.url)
}
