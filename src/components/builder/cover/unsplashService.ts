/**
 * Service Unsplash — recherche API + fallback images d’exemple.
 * Auth : query param `client_id` (VITE_UNSPLASH_ACCESS_KEY).
 */

export type PickerImage = {
  id: string
  url: string
  thumb: string
  alt: string
  labels: string[]
  photographer?: string
}

export type UnsplashSearchResult = {
  images: PickerImage[]
  /** Erreur bloquante uniquement si aucune image n’est disponible. */
  error: string | null
  /** Avertissement non bloquant (fallback mock). */
  warning: string | null
  source: 'api' | 'fallback'
}

/** Message unique affiché en bannière ambre lors d’un fallback. */
export const UNSPLASH_FALLBACK_WARNING =
  "Impossible de joindre l'API Unsplash (réseau / VPN / proxy). Affichage des images d'exemple."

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
  return {
    id: photo.id,
    url: photo.urls.regular,
    thumb: photo.urls.small,
    alt: photo.alt_description || photo.description || 'Image Unsplash',
    labels: [],
    photographer: photo.user?.name,
  }
}

const rawKey =
  (typeof import.meta.env.VITE_UNSPLASH_ACCESS_KEY === 'string'
    ? import.meta.env.VITE_UNSPLASH_ACCESS_KEY
    : '') || 'khkWDcwLMC3xSzndmR-IMbHl2F2syr8XxK6EHPBxSDc'
const UNSPLASH_ACCESS_KEY = rawKey.trim().replace(/^["']|["']$/g, '')

function curatedFallback(query: string): UnsplashSearchResult {
  const images = searchCuratedImages(query)
  return {
    images,
    error: null,
    warning: UNSPLASH_FALLBACK_WARNING,
    source: 'fallback',
  }
}

/**
 * Recherche Unsplash (`/search/photos` ou `/photos`).
 * Auth : uniquement `Authorization: Client-ID …` (pas de `client_id` en query).
 * Échec API → mock + warning (error = null).
 */
export async function searchUnsplashImages(query: string): Promise<UnsplashSearchResult> {
  const trimmed = query.trim()

  const headers = {
    'Accept-Version': 'v1',
    Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}`,
  }

  const params = new URLSearchParams({
    per_page: '30',
  })

  let endpoint: string
  if (trimmed) {
    params.set('query', trimmed)
    params.set('orientation', 'landscape')
    endpoint = `https://api.unsplash.com/search/photos?${params.toString()}`
  } else {
    params.set('order_by', 'popular')
    endpoint = `https://api.unsplash.com/photos?${params.toString()}`
  }

  try {
    const response = await fetch(endpoint, { headers })
    const bodyText = await response.text()

    if (!response.ok) {
      console.error('[Unsplash Error]', response.status, response.statusText)
      return curatedFallback(trimmed)
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(bodyText) as unknown
    } catch (parseError) {
      console.error('[Unsplash Error]', 'invalid JSON', parseError)
      return curatedFallback(trimmed)
    }

    const images = trimmed
      ? ((parsed as { results?: UnsplashApiPhoto[] }).results ?? []).map(mapApiPhoto)
      : (Array.isArray(parsed) ? (parsed as UnsplashApiPhoto[]) : []).map(mapApiPhoto)

    return { images, error: null, warning: null, source: 'api' }
  } catch (networkError) {
    console.error(
      '[Unsplash Error]',
      'network',
      networkError instanceof Error ? networkError.message : networkError,
    )
    return curatedFallback(trimmed)
  }
}
