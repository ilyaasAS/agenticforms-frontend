/** Helpers URL / résolution d’image — la recherche Unsplash vit dans `unsplashService.ts`. */
export type {
  PickerImage,
  UnsplashSearchResult,
} from './unsplashService'
export {
  CURATED_UNSPLASH_IMAGES,
  searchCuratedImages,
  searchUnsplashImages,
  UNSPLASH_FALLBACK_WARNING,
} from './unsplashService'

import { searchCuratedImages } from './unsplashService'

export function looksLikeDirectImageUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim())
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false
    const path = parsed.pathname.toLowerCase()
    return /\.(avif|bmp|gif|jpe?g|png|svg|webp)(\?.*)?$/i.test(path)
  } catch {
    return false
  }
}

export function isHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim())
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function verifyImageUrl(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const trimmed = url.trim()
    if (!trimmed) {
      resolve(false)
      return
    }
    const allowed =
      trimmed.startsWith('data:image/') ||
      isHttpUrl(trimmed) ||
      trimmed.startsWith('/api/') ||
      trimmed.startsWith('/v1/') ||
      trimmed.includes('/media/proxy?')
    if (!allowed) {
      resolve(false)
      return
    }

    const img = new Image()
    const timer = window.setTimeout(() => {
      img.onload = null
      img.onerror = null
      resolve(false)
    }, 8000)

    img.onload = () => {
      window.clearTimeout(timer)
      resolve(img.naturalWidth > 0)
    }
    img.onerror = () => {
      window.clearTimeout(timer)
      resolve(false)
    }
    img.referrerPolicy = 'no-referrer'
    img.src = trimmed
  })
}

/**
 * Teste l’URL ; si échec, tente le proxy backend. Renvoie l’URL affichable.
 * Ne renvoie jamais une URL qui casse l’affichage.
 */
export async function loadDisplayableImage(url: string): Promise<{ ok: true; displayUrl: string } | { ok: false }> {
  const trimmed = url.trim()
  if (!trimmed) return { ok: false }

  if (await verifyImageUrl(trimmed)) {
    return { ok: true, displayUrl: trimmed }
  }

  try {
    const { mediaProxyUrl, isMediaProxyUrl } = await import('../../../api/mediaApi')
    if (isMediaProxyUrl(trimmed)) return { ok: false }
    const proxied = mediaProxyUrl(trimmed)
    if (await verifyImageUrl(proxied)) {
      return { ok: true, displayUrl: proxied }
    }
  } catch {
    // ignore
  }

  return { ok: false }
}

export function isLikelyWebpageUrl(url: string): boolean {
  if (!isHttpUrl(url)) return false
  if (looksLikeDirectImageUrl(url)) return false
  try {
    const parsed = new URL(url.trim())
    const path = parsed.pathname || '/'
    return path.endsWith('/') || !/\.[a-z0-9]{2,5}$/i.test(path)
  } catch {
    return false
  }
}

/** Heuristiques d’hôtes connus (sans fetch). */
export function resolveKnownImagePatterns(url: string): string | null {
  try {
    const parsed = new URL(url.trim())
    const host = parsed.hostname.toLowerCase()

    // Déjà un hotlink Unsplash CDN
    if (host === 'images.unsplash.com') {
      return url.trim()
    }

    // Imgur page → tentative i.imgur.com
    if (host === 'imgur.com' || host === 'www.imgur.com') {
      const id = parsed.pathname.split('/').filter(Boolean).pop()
      if (id && !id.includes('.')) {
        return `https://i.imgur.com/${id}.jpg`
      }
    }

    return null
  } catch {
    return null
  }
}

function slugKeywords(url: string): string {
  try {
    const parsed = new URL(url.trim())
    return decodeURIComponent(parsed.pathname)
      .split('/')
      .filter(Boolean)
      .pop()
      ?.replace(/[-_]+/g, ' ')
      .replace(/\.(html?|php|aspx?)$/i, '')
      .trim() ?? ''
  } catch {
    return ''
  }
}

export type ResolveImageResult = {
  ok: boolean
  /** URL canonique http(s) à garder dans l’input / à persister (jamais le chemin proxy). */
  url: string | null
  /** URL pour l’aperçu (peut être le proxy same-origin). */
  displayUrl: string | null
  source: 'direct' | 'pattern' | 'og' | 'fallback' | 'none'
  extracting: boolean
  message?: string
}

/**
 * Pipeline intelligent :
 * 1) hotlink direct
 * 2) patterns d’hôtes
 * 3) proxy backend og:image
 * 4) fallback catalogue (mots-clés du slug)
 */
export async function resolveImageFromUrl(
  input: string,
  onPhase?: (phase: 'checking' | 'extracting' | 'fallback') => void,
): Promise<ResolveImageResult> {
  const trimmed = input.trim()
  if (!trimmed || !isHttpUrl(trimmed)) {
    return {
      ok: false,
      url: null,
      displayUrl: null,
      source: 'none',
      extracting: false,
      message: 'URL invalide',
    }
  }

  onPhase?.('checking')
  const direct = await loadDisplayableImage(trimmed)
  if (direct.ok) {
    return {
      ok: true,
      url: trimmed,
      displayUrl: direct.displayUrl,
      source: 'direct',
      extracting: false,
    }
  }

  const patterned = resolveKnownImagePatterns(trimmed)
  if (patterned) {
    const patternedLoad = await loadDisplayableImage(patterned)
    if (patternedLoad.ok) {
      return {
        ok: true,
        url: patterned,
        displayUrl: patternedLoad.displayUrl,
        source: 'pattern',
        extracting: false,
      }
    }
  }

  if (isLikelyWebpageUrl(trimmed) || !looksLikeDirectImageUrl(trimmed)) {
    onPhase?.('extracting')
    try {
      const { resolveImageFromPage } = await import('../../../api/mediaApi')
      const remote = await resolveImageFromPage(trimmed)
      if (remote.ok && remote.imageUrl) {
        const loaded = await loadDisplayableImage(remote.imageUrl)
        if (loaded.ok) {
          return {
            ok: true,
            url: remote.imageUrl,
            displayUrl: loaded.displayUrl,
            source: remote.source === 'direct' ? 'direct' : 'og',
            extracting: false,
          }
        }
      }
    } catch {
      // proxy indisponible / non authentifié
    }
  }

  onPhase?.('fallback')
  const keywords = slugKeywords(trimmed)
  if (keywords) {
    const curated = searchCuratedImages(keywords)
    for (const candidate of curated.slice(0, 6)) {
      const loaded = await loadDisplayableImage(candidate.url)
      if (loaded.ok) {
        return {
          ok: true,
          url: candidate.url,
          displayUrl: loaded.displayUrl,
          source: 'fallback',
          extracting: false,
          message: `Suggestion basée sur « ${keywords} »`,
        }
      }
    }
  }

  // Dernière chance : proxy same-origin pour hotlinks bloqués (ex. SVG GitHub Raw)
  try {
    const { mediaProxyUrl } = await import('../../../api/mediaApi')
    const proxied = mediaProxyUrl(trimmed)
    const loaded = await loadDisplayableImage(proxied)
    if (loaded.ok) {
      return {
        ok: true,
        url: trimmed,
        displayUrl: loaded.displayUrl,
        source: 'direct',
        extracting: false,
      }
    }
  } catch {
    // ignore
  }

  return {
    ok: false,
    url: null,
    displayUrl: null,
    source: 'none',
    extracting: false,
    message: 'Impossible d’extraire une image depuis cette page.',
  }
}

export const DEMO_IMAGE_LINKS: Array<{ label: string; url: string }> = [
  {
    label: 'Burger',
    url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop',
  },
  {
    label: 'Pizza',
    url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&auto=format&fit=crop',
  },
  {
    label: 'Paysage',
    url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=500&auto=format&fit=crop',
  },
]

/** URL démo garantie (bouton « Utiliser une image de démonstration »). */
export const GUARANTEED_DEMO_IMAGE_URL = DEMO_IMAGE_LINKS[0].url
