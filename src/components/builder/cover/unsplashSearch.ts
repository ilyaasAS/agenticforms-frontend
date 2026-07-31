export type PickerImage = {
  id: string
  url: string
  thumb: string
  alt: string
  labels: string[]
  photographer?: string
}

function u(id: string, photoId: string, alt: string, labels: string[]): PickerImage {
  const base = `https://images.unsplash.com/${photoId}`
  return {
    id,
    url: `${base}?auto=format&fit=crop&w=1200&q=80`,
    thumb: `${base}?auto=format&fit=crop&w=400&q=80`,
    alt,
    labels,
  }
}

/** Catalogue local étendu (mots-clés FR/EN) — fallback si pas de clé Unsplash. */
export const CURATED_UNSPLASH_IMAGES: PickerImage[] = [
  u('abstract-1', 'photo-1618005182384-a83a8bd57fbe', 'Vagues abstraites violettes', [
    'abstrait',
    'violet',
    'art',
    'abstract',
  ]),
  u('abstract-2', 'photo-1579546929518-9e396f3cc809', 'Dégradé coloré', [
    'dégradé',
    'couleur',
    'abstrait',
    'gradient',
  ]),
  u('abstract-3', 'photo-1557672172-298e090bd0f1', 'Texture liquide bleue', [
    'texture',
    'bleu',
    'liquide',
    'blue',
  ]),
  u('abstract-4', 'photo-1558591710-4b4a1ae0f04d', 'Formes 3D pastel', [
    'pastel',
    'forme',
    '3d',
    'abstract',
  ]),
  u('burger-1', 'photo-1568901346375-23c9450c58cd', 'Burger gourmet', [
    'burger',
    'hamburger',
    'food',
    'restaurant',
    'nourriture',
  ]),
  u('burger-2', 'photo-1550547660-d9450f859349', 'Hamburger et frites', [
    'burger',
    'hamburger',
    'fries',
    'food',
    'restaurant',
  ]),
  u('burger-3', 'photo-1571091718767-18b5b1457add', 'Burger double', [
    'burger',
    'hamburger',
    'food',
    'viande',
  ]),
  u('burger-4', 'photo-1553979459-d2229ba7433b', 'Cheeseburger', [
    'burger',
    'cheese',
    'hamburger',
    'food',
  ]),
  u('pizza-1', 'photo-1565299624946-b28f40a0ae38', 'Pizza margherita', [
    'pizza',
    'food',
    'italien',
    'italian',
    'fromage',
    'restaurant',
  ]),
  u('pizza-2', 'photo-1513104890138-7c749659a591', 'Part de pizza', [
    'pizza',
    'food',
    'pepperoni',
    'restaurant',
  ]),
  u('pizza-3', 'photo-1574071318508-1cdbab80d002', 'Pizza au four', [
    'pizza',
    'food',
    'four',
    'italien',
  ]),
  u('pizza-4', 'photo-1594007654729-407eedc4be65', 'Pizza pepperoni', [
    'pizza',
    'pepperoni',
    'food',
    'fromage',
  ]),
  u('pizza-5', 'photo-1604382354936-07c5d9983bd8', 'Pizza artisanale', [
    'pizza',
    'food',
    'artisan',
    'restaurant',
  ]),
  u('pasta-1', 'photo-1621996346565-e3dbc646d9a9', 'Pâtes italiennes', [
    'pasta',
    'pâtes',
    'food',
    'italien',
    'italian',
  ]),
  u('sushi-1', 'photo-1579871494447-9811cf80d66c', 'Sushi', [
    'sushi',
    'japonais',
    'food',
    'poisson',
  ]),
  u('salad-1', 'photo-1512621776951-a57141f2eefd', 'Salade fraîche', [
    'salade',
    'salad',
    'healthy',
    'food',
    'légumes',
  ]),
  u('coffee-1', 'photo-1495474472287-4d71bcdd2085', 'Café', [
    'café',
    'coffee',
    'boisson',
    'drink',
  ]),
  u('coffee-2', 'photo-1509042239860-f550ce710b93', 'Tasse de café', [
    'café',
    'coffee',
    'boisson',
  ]),
  u('dessert-1', 'photo-1551024601-bec78aea704b', 'Dessert', [
    'dessert',
    'sweet',
    'food',
    'gâteau',
    'cake',
  ]),
  u('nature-1', 'photo-1506905925346-21bda4d32df4', 'Montagnes', [
    'nature',
    'montagne',
    'paysage',
    'mountain',
    'landscape',
  ]),
  u('nature-2', 'photo-1441974231531-c6227db76b6e', 'Forêt', [
    'nature',
    'forêt',
    'forest',
    'trees',
    'vert',
  ]),
  u('beach-1', 'photo-1507525428034-b723cf961d3e', 'Plage', [
    'plage',
    'beach',
    'mer',
    'ocean',
    'été',
    'summer',
  ]),
  u('office-1', 'photo-1497366216548-37526070297c', 'Bureau moderne', [
    'bureau',
    'office',
    'travail',
    'work',
  ]),
  u('tech-1', 'photo-1518770660439-4636190af475', 'Technologie', [
    'tech',
    'technologie',
    'circuit',
    'computer',
  ]),
  u('city-1', 'photo-1477959858617-67f85b3b74c7', 'Ville de nuit', [
    'ville',
    'city',
    'night',
    'urbain',
  ]),
  u('city-2', 'photo-1480714378408-67cf0d13bc1b', 'Skyline', [
    'ville',
    'city',
    'skyline',
    'urbain',
  ]),
  u('team-1', 'photo-1522071820081-009f0129c71c', 'Équipe', [
    'équipe',
    'team',
    'people',
    'bureau',
    'collaboration',
  ]),
  u('dog-1', 'photo-1587300003388-59208cc962cb', 'Chien', [
    'chien',
    'dog',
    'animal',
    'pet',
  ]),
  u('cat-1', 'photo-1514888286974-6c03e2ca1dba', 'Chat', [
    'chat',
    'cat',
    'animal',
    'pet',
  ]),
  u('flower-1', 'photo-1490750967868-88aa4486c946', 'Fleurs', [
    'fleur',
    'flower',
    'nature',
    'spring',
  ]),
  u('car-1', 'photo-1492144534655-ae79c964c9d7', 'Voiture', [
    'voiture',
    'car',
    'auto',
    'vehicle',
  ]),
  u('book-1', 'photo-1512820790803-83ca734da794', 'Livres', [
    'livre',
    'book',
    'lecture',
    'reading',
  ]),
]

function normalizeTokens(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/[\s,;/+_-]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2)
}

export function searchCuratedImages(query: string): PickerImage[] {
  const tokens = normalizeTokens(query)
  if (tokens.length === 0) return CURATED_UNSPLASH_IMAGES

  return CURATED_UNSPLASH_IMAGES.filter((image) => {
    const haystack = [image.alt, ...image.labels].join(' ').toLowerCase()
    return tokens.every(
      (token) =>
        haystack.includes(token) || image.labels.some((label) => label.toLowerCase().includes(token)),
    )
  })
}

type UnsplashApiPhoto = {
  id: string
  alt_description: string | null
  description: string | null
  urls: { regular: string; small: string }
  user?: { name?: string }
}

function mapApiPhoto(photo: UnsplashApiPhoto): PickerImage {
  // Utiliser les URLs Unsplash telles quelles (déjà valides).
  return {
    id: photo.id,
    url: photo.urls.regular,
    thumb: photo.urls.small,
    alt: photo.alt_description || photo.description || 'Image Unsplash',
    labels: [],
    photographer: photo.user?.name,
  }
}

/**
 * Recherche Unsplash (clé optionnelle `VITE_UNSPLASH_ACCESS_KEY`),
 * sinon catalogue local curaté étendu.
 */
export async function searchUnsplashImages(query: string): Promise<PickerImage[]> {
  const trimmed = query.trim()
  const accessKey = import.meta.env.VITE_UNSPLASH_ACCESS_KEY as string | undefined

  if (accessKey) {
    try {
      const endpoint = trimmed
        ? `https://api.unsplash.com/search/photos?query=${encodeURIComponent(trimmed)}&per_page=30&orientation=landscape`
        : `https://api.unsplash.com/photos?per_page=30&order_by=popular`

      const response = await fetch(endpoint, {
        headers: { Authorization: `Client-ID ${accessKey}` },
      })
      if (!response.ok) throw new Error(`Unsplash ${response.status}`)

      if (trimmed) {
        const data = (await response.json()) as { results: UnsplashApiPhoto[] }
        const mapped = (data.results ?? []).map(mapApiPhoto)
        if (mapped.length > 0) return mapped
      } else {
        const photos = (await response.json()) as UnsplashApiPhoto[]
        const mapped = photos.map(mapApiPhoto)
        if (mapped.length > 0) return mapped
      }
    } catch {
      // fallback curaté
    }
  }

  return searchCuratedImages(trimmed)
}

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
