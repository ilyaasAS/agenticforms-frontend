import { apiRequest } from './client'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api'

export type ResolveImageApiResponse = {
  ok: boolean
  imageUrl: string | null
  source: string | null
  message: string | null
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
